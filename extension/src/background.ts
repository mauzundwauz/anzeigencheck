import type { AnalyzeRequest, AnalyzeResult } from "../../src/lib/ai/schema";
import type { AdSnapshot, CheckResult } from "../../src/lib/check/types";
import type { LinkVerdict } from "../../src/lib/check/webrisk";
import { connectUrl, creditUrl } from "./connect";
import { registerShopWarning, shopStatus, type ShopMessage } from "./shops";

/**
 * Service worker: owns the device id and talks to the API, so the content
 * script never needs network access of its own (and no CORS on the API).
 */

declare const __API_BASE_URL__: string;

export type CheckMessage = { type: "check"; ad: AdSnapshot };
/** Opens the website: "connect" links this device to an account, "credit" buys a single AI analysis. */
export type ConnectMessage = { type: "connect" | "credit" };
/** "day": today's limit of this device; "month": the Pro account's monthly quota. */
export type LimitPeriod = "day" | "month";
/** Usage that /api/analyze returns with a result (Pro month quota or bought single analyses). */
export type AiUsage = { remaining: number; limit: number; period: "month" | "credits"; source: "pro" | "credit"; credits: number };
/** Background -> content script: the user marked text and picked "check chat". */
export type ChatMessage = { type: "chat"; text: string };
/** Content script -> background: AI analysis (Pro). Texts are already redacted. */
export type AnalyzeMessage = { type: "analyze"; request: Omit<AnalyzeRequest, "deviceId"> };
export type AnalyzeReply =
  | { ok: true; result: AnalyzeResult & { usage?: AiUsage } }
  | { ok: false; error: "pro_required" | "limit_reached" | "invalid_request" | "network" | "unavailable"; limit?: number; period?: LimitPeriod };
/** Content script -> background: chat links (scheme, host, path only) for the Web Risk check. */
export type LinksMessage = { type: "links"; urls: string[] };
export type LinksReply =
  | { ok: true; dangerous: LinkVerdict[]; checked: number }
  | { ok: false; error: "limit_reached" | "invalid_request" | "network" | "unavailable"; limit?: number };
export type CheckReply =
  | { ok: true; result: CheckResult }
  | { ok: false; error: "limit_reached" | "invalid_request" | "network" | "unavailable"; limit?: number; period?: LimitPeriod };

async function deviceId(): Promise<string> {
  const { deviceId: stored } = await chrome.storage.local.get("deviceId");
  if (typeof stored === "string") return stored;
  const id = crypto.randomUUID();
  await chrome.storage.local.set({ deviceId: id });
  return id;
}

/** limit and period of a 429 body; older APIs send no period, which means "day". */
async function limitInfo(res: Response): Promise<{ limit?: number; period: LimitPeriod }> {
  const body = (await res.json().catch(() => ({}))) as { limit?: number; period?: string };
  return { limit: body.limit, period: body.period === "month" ? "month" : "day" };
}

async function check(ad: AdSnapshot): Promise<CheckReply> {
  try {
    const res = await fetch(`${__API_BASE_URL__}/api/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: await deviceId(), ad }),
    });
    if (res.status === 429) return { ok: false, error: "limit_reached", ...(await limitInfo(res)) };
    if (res.status === 400) return { ok: false, error: "invalid_request" };
    if (!res.ok) return { ok: false, error: "unavailable" };
    return { ok: true, result: (await res.json()) as CheckResult };
  } catch {
    return { ok: false, error: "network" };
  }
}

async function analyze(request: AnalyzeMessage["request"]): Promise<AnalyzeReply> {
  try {
    const res = await fetch(`${__API_BASE_URL__}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: await deviceId(), ...request }),
    });
    if (res.status === 402) return { ok: false, error: "pro_required" };
    if (res.status === 429) return { ok: false, error: "limit_reached", ...(await limitInfo(res)) };
    if (res.status === 400) return { ok: false, error: "invalid_request" };
    if (!res.ok) return { ok: false, error: "unavailable" };
    return { ok: true, result: (await res.json()) as AnalyzeResult & { usage?: AiUsage } };
  } catch {
    return { ok: false, error: "network" };
  }
}

async function checkLinks(urls: string[]): Promise<LinksReply> {
  try {
    const res = await fetch(`${__API_BASE_URL__}/api/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: await deviceId(), urls }),
    });
    if (res.status === 429) {
      const body = (await res.json()) as { limit?: number };
      return { ok: false, error: "limit_reached", limit: body.limit };
    }
    if (res.status === 400) return { ok: false, error: "invalid_request" };
    if (!res.ok) return { ok: false, error: "unavailable" };
    const body = (await res.json()) as { dangerous: LinkVerdict[]; checked: number };
    return { ok: true, dangerous: body.dangerous, checked: body.checked };
  } catch {
    return { ok: false, error: "network" };
  }
}

async function openSite(target: ConnectMessage["type"]): Promise<void> {
  const lang = chrome.i18n.getUILanguage();
  const url = target === "credit" ? creditUrl(__API_BASE_URL__, lang) : connectUrl(__API_BASE_URL__, await deviceId(), lang);
  await chrome.tabs.create({ url });
}

chrome.runtime.onMessage.addListener((msg: CheckMessage | ConnectMessage | AnalyzeMessage | LinksMessage | ShopMessage, _sender, sendResponse) => {
  if (msg?.type === "shop") {
    shopStatus(msg.url).then(sendResponse);
    return true;
  }
  if (msg?.type === "links") {
    checkLinks(msg.urls).then(sendResponse);
    return true;
  }
  if (msg?.type === "analyze") {
    analyze(msg.request).then(sendResponse);
    return true;
  }
  if (msg?.type === "connect" || msg?.type === "credit") {
    openSite(msg.type).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type !== "check") return false;
  check(msg.ad).then(sendResponse);
  return true; // async response
});

/** Same pages as the content script in manifest.json. */
const CONTENT_PAGES = [
  "https://www.kleinanzeigen.de/*",
  "https://www.willhaben.at/*",
  "https://www.markt.de/*",
  "https://www.vinted.de/*",
  "https://www.vinted.at/*",
  "https://www.ebay.de/*",
  "https://www.ebay.at/*",
];

// Context menu on marked text: the chat is checked in the page itself, nothing is sent anywhere.
const CHAT_MENU_ID = "check-chat";
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: CHAT_MENU_ID,
    title: chrome.i18n.getMessage("chat_menu"),
    contexts: ["selection"],
    documentUrlPatterns: CONTENT_PAGES,
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== CHAT_MENU_ID || tab?.id === undefined || !info.selectionText) return;
  void chrome.tabs.sendMessage(tab.id, { type: "chat", text: info.selectionText } satisfies ChatMessage);
});

registerShopWarning();
