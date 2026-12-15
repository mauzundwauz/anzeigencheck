import type { CheckResult, Finding, SearchHit } from "../../src/lib/check/types";
import type { AnalyzeResult } from "../../src/lib/ai/schema";
import { evaluateChat } from "../../src/lib/check/chat";
import { redactPII } from "../../src/lib/check/redact";
import type { AdSnapshot } from "../../src/lib/check/types";
import { extractLinks, linkFindings } from "../../src/lib/check/webrisk";
import type {
  AnalyzeMessage,
  AnalyzeReply,
  ChatMessage,
  CheckMessage,
  CheckReply,
  AiUsage,
  ConnectMessage,
  LinksMessage,
  LinksReply,
} from "./background";
import { DESC_REPLY, DESC_REQUEST } from "./ebay-desc-protocol";
import { extractAd, listingPlatform } from "./extract";

/**
 * Content script on Kleinanzeigen, willhaben, markt.de, Vinted and eBay. On listing pages it adds a "Check
 * listing" button; on message pages a floating "Check chat" button; on every
 * page the context menu can check marked text. Chats are checked right here,
 * they never leave the browser. Everything lives in a shadow root so the
 * page's CSS cannot break it; all text goes in via textContent.
 */

const t = (key: string, subs?: string | string[]) => chrome.i18n.getMessage(key, subs) || key;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, txt?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}

const STYLE = `
:host { all: initial; }
.wrap { font: 14px/1.45 system-ui, sans-serif; color: #1d1d1b; margin: 12px 0; }
button.go { background: #0f7b4a; color: #fff; border: 0; border-radius: 8px; padding: 10px 14px; font: inherit; font-weight: 600; cursor: pointer; }
button.go[disabled] { opacity: .6; cursor: default; }
.panel { margin-top: 10px; border: 1px solid #ddd; border-radius: 10px; padding: 12px 14px; background: #fff; }
.level { font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 8px; }
.dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
.low .dot { background: #2e9e5b; } .medium .dot { background: #e0a100; } .high .dot { background: #d23c2c; }
ul { margin: 8px 0 0; padding-left: 18px; }
li { margin: 3px 0; }
h4 { margin: 12px 0 4px; font-size: 13px; }
a { color: #0b5cad; word-break: break-all; }
.muted { color: #666; font-size: 12px; margin-top: 10px; }
button.link { background: none; border: 0; padding: 0; color: #0b5cad; font: inherit; font-size: 12px; text-decoration: underline; cursor: pointer; margin-top: 8px; }
.pro { color: #0f7b4a; font-weight: 600; }
.float { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; max-width: min(380px, calc(100vw - 32px)); margin: 0; }
.float .panel { box-shadow: 0 6px 24px rgba(0,0,0,.18); max-height: 60vh; overflow: auto; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
button.close { background: none; border: 0; font: inherit; font-size: 18px; line-height: 1; cursor: pointer; color: #666; }
`;

function findingText(f: Finding): string {
  const p = f.params ?? {};
  const sub = p.count ?? p.days ?? p.host ?? p.median;
  if (sub === undefined) return t(`finding_${f.code}`);
  return t(`finding_${f.code}`, p.source === undefined ? [String(sub)] : [String(sub), String(p.source)]);
}

function hitList(title: string, hits: SearchHit[]): HTMLElement | null {
  if (hits.length === 0) return null;
  const box = el("div");
  box.append(el("h4", undefined, title));
  const ul = el("ul");
  for (const h of hits.slice(0, 5)) {
    if (!/^https?:\/\//.test(h.url)) continue;
    const li = el("li");
    const a = el("a", undefined, h.title || h.url);
    a.href = h.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    li.append(a);
    ul.append(li);
  }
  box.append(ul);
  return box;
}

function connectLink(key: string, target: ConnectMessage["type"] = "connect"): HTMLElement {
  const b = el("button", "link", t(key));
  b.type = "button";
  b.addEventListener("click", () => void chrome.runtime.sendMessage({ type: target } satisfies ConnectMessage));
  return b;
}

/** Link to buy a single AI analysis; it counts for devices linked to the account. */
function creditLink(box: HTMLElement) {
  box.append(connectLink("credit_buy", "credit"), el("div", "muted", t("credit_hint")));
}

function aiUsageNote(u: AiUsage | undefined): HTMLElement | null {
  if (!u) return null;
  if (u.period === "month") return el("div", "muted", t("ai_remaining_month", [String(u.remaining), String(u.limit)]));
  return el("div", "muted", t("ai_remaining_credits", [String(u.credits)]));
}

function renderLevel(panel: HTMLElement, r: Pick<CheckResult, "level" | "findings">, noFindingsKey: string) {
  const level = el("div", `level ${r.level}`);
  level.append(el("span", "dot"), el("span", undefined, t(`level_${r.level}`)));
  panel.append(level);

  if (r.findings.length === 0) {
    panel.append(el("p", undefined, t(noFindingsKey)));
  } else {
    const ul = el("ul");
    r.findings.forEach((f) => ul.append(el("li", undefined, findingText(f))));
    panel.append(ul);
  }
}

function accountAgeDays(activeSince: string | null): number | null {
  if (!activeSince) return null;
  const days = Math.floor((Date.now() - Date.parse(`${activeSince}T00:00:00Z`)) / 86_400_000);
  return Number.isFinite(days) && days >= 0 ? days : null;
}

/** Request for the AI analysis of a listing: no seller name, no images, texts redacted. */
function listingRequest(ad: AdSnapshot, findings: Finding[]): AnalyzeMessage["request"] {
  const names = [ad.seller.name];
  return {
    lang: chrome.i18n.getUILanguage().toLowerCase().startsWith("de") ? "de" : "en",
    kind: "listing",
    listing: {
      title: redactPII(ad.title, names),
      price: ad.price,
      description: redactPII(ad.description, names),
      isCommercial: ad.seller.isCommercial,
      shippingOnly: ad.shippingOnly,
      accountAgeDays: accountAgeDays(ad.seller.activeSince),
    },
    findings: findings.map((f) => f.code),
  };
}

function chatRequest(text: string, findings: Finding[]): AnalyzeMessage["request"] {
  return {
    lang: chrome.i18n.getUILanguage().toLowerCase().startsWith("de") ? "de" : "en",
    kind: "chat",
    chat: redactPII(text).slice(0, 8_000),
    findings: findings.map((f) => f.code),
  };
}

function renderAnalysis(box: HTMLElement, a: AnalyzeResult) {
  box.replaceChildren(el("h4", undefined, t("ai_title")));
  const level = el("div", `level ${a.level}`);
  level.append(el("span", "dot"), el("span", undefined, t("ai_score", [String(a.riskScore)])));
  box.append(level);
  if (a.redFlags.length) {
    const ul = el("ul");
    for (const f of a.redFlags) {
      const li = el("li");
      li.append(el("strong", undefined, f.title), document.createTextNode(`: ${f.explanation}`));
      ul.append(li);
    }
    box.append(ul);
  }
  if (a.priceAssessment) box.append(el("p", undefined, `${t("ai_price")} ${a.priceAssessment}`));
  box.append(el("p", undefined, a.recommendation), el("div", "muted", t("ai_disclaimer")));
}

/** "AI analysis (Pro)" button; the box below it shows the result or why not. */
function aiButton(request: () => AnalyzeMessage["request"]): HTMLElement {
  const wrap = el("div");
  const button = el("button", "link", t("ai_button"));
  button.type = "button";
  const box = el("div");
  wrap.append(button, box);
  button.addEventListener("click", async () => {
    button.disabled = true;
    box.replaceChildren(el("p", "muted", t("ai_running")));
    const reply = (await chrome.runtime.sendMessage({ type: "analyze", request: request() } satisfies AnalyzeMessage)) as AnalyzeReply;
    button.disabled = false;
    if (reply.ok) {
      button.hidden = true;
      renderAnalysis(box, reply.result);
      const note = aiUsageNote(reply.result.usage);
      if (note) box.append(note);
      return;
    }
    const month = reply.error === "limit_reached" && reply.period === "month";
    const key = month ? "ai_error_limit_reached_month" : `ai_error_${reply.error}`;
    box.replaceChildren(el("p", undefined, t(key, reply.limit ? [String(reply.limit)] : undefined)));
    if (reply.error === "pro_required") box.append(connectLink("connect_pro"));
    if (reply.error === "pro_required" || month) creditLink(box);
  });
  return wrap;
}

/**
 * Chat links are only sent when the user asks for it, and only as
 * scheme://host/path (query strings can carry tokens or names).
 */
function linkButton(urls: string[]): HTMLElement {
  const wrap = el("div");
  const button = el("button", "link", t("links_button", [String(urls.length)]));
  button.type = "button";
  const box = el("div");
  wrap.append(button, box);
  button.addEventListener("click", async () => {
    button.disabled = true;
    box.replaceChildren(el("p", "muted", t("links_running")));
    const reply = (await chrome.runtime.sendMessage({ type: "links", urls } satisfies LinksMessage)) as LinksReply;
    button.disabled = false;
    if (!reply.ok) {
      box.replaceChildren(el("p", undefined, t(`links_error_${reply.error}`, reply.limit ? [String(reply.limit)] : undefined)));
      return;
    }
    button.hidden = true;
    box.replaceChildren(el("h4", undefined, t("links_title")));
    const findings = linkFindings({ status: "ok", dangerous: reply.dangerous });
    if (findings.length === 0) {
      box.append(el("p", undefined, t("links_none", [String(reply.checked)])));
      return;
    }
    const ul = el("ul");
    for (const v of reply.dangerous) ul.append(el("li", undefined, t("finding_dangerous_link", [v.host])));
    box.append(ul);
  });
  return wrap;
}

function renderResult(panel: HTMLElement, r: CheckResult, ad: AdSnapshot) {
  panel.replaceChildren();
  renderLevel(panel, r, "no_findings");

  const img = hitList(t("image_matches"), r.imageMatches);
  const txt = hitList(t("text_matches"), r.textMatches);
  if (img) panel.append(img);
  if (txt) panel.append(txt);

  const notes: string[] = [];
  if (r.providers.reverseImage !== "ok") notes.push(t("provider_image_missing"));
  if (r.providers.textMatch !== "ok") notes.push(t("provider_text_missing"));
  if (r.providers.linkCheck === "error") notes.push(t("provider_links_missing"));
  if (r.providers.priceCheck === "error") notes.push(t("provider_price_missing"));
  const pro = r.usage.plan === "pro";
  if (r.usage.period === "month") notes.push(t("remaining_month", [String(r.usage.remaining), String(r.usage.limit)]));
  else if (!pro) notes.push(t("remaining", [String(r.usage.remaining), String(r.usage.limit)]));
  notes.push(t("disclaimer"));
  if (pro) panel.append(el("div", "muted pro", t("plan_pro")));
  notes.forEach((n) => panel.append(el("div", "muted", n)));
  panel.append(aiButton(() => listingRequest(ad, r.findings)));
  if (!pro) panel.append(connectLink("connect_account"));
}

function renderError(panel: HTMLElement, reply: Extract<CheckReply, { ok: false }>) {
  const month = reply.error === "limit_reached" && reply.period === "month";
  const key = month ? "error_limit_reached_month" : `error_${reply.error}`;
  panel.replaceChildren(el("p", undefined, t(key, reply.limit ? [String(reply.limit)] : undefined)));
  if (month) creditLink(panel);
  else if (reply.error === "limit_reached") panel.append(connectLink("connect_pro"));
}

/** Where the button goes on each platform's listing page (after this element). */
function listingAnchor(): Element | null {
  switch (listingPlatform(location.href)) {
    case "kleinanzeigen":
      return document.querySelector("#viewad-title")?.closest("section, div") ?? document.querySelector("#viewad-main");
    case "willhaben":
      return document.querySelector('[data-testid="ad-detail-header"]') ?? document.querySelector("h1")?.parentElement ?? null;
    case "markt":
      return document.querySelector(".clsy-c-expose-details") ?? document.querySelector(".clsy-c-expose__subject");
    case "vinted":
      return document.querySelector('[data-testid="item-page-summary-plugin"]') ?? document.querySelector("h1");
    case "ebay":
      return document.querySelector(".x-item-title") ?? document.querySelector("h1.x-item-title__mainTitle");
    default:
      return null;
  }
}

function mountListing() {
  const existing = document.getElementById("anzeigencheck-root");
  // single-page apps (willhaben, Vinted) swap the page without reloading: drop a stale button
  if (existing && existing.dataset.url === location.href) return;
  existing?.remove();
  const anchor = listingAnchor();
  if (!anchor) return;

  const host = el("div");
  host.id = "anzeigencheck-root";
  host.dataset.url = location.href;
  const root = host.attachShadow({ mode: "open" });
  const style = el("style", undefined, STYLE);
  const wrap = el("div", "wrap");
  const button = el("button", "go", t("button_check"));
  const panel = el("div", "panel");
  panel.hidden = true;
  wrap.append(button, panel);
  root.append(style, wrap);
  anchor.after(host);

  button.addEventListener("click", async () => {
    const ad = extractAd(document, location.href);
    if (ad?.platform === "ebay") {
      const desc = await ebayDescription();
      if (desc) ad.description = desc.slice(0, 10_000);
    }
    panel.hidden = false;
    if (!ad) {
      panel.replaceChildren(el("p", undefined, t("error_not_a_listing")));
      return;
    }
    button.disabled = true;
    button.textContent = t("button_checking");
    panel.replaceChildren(el("p", undefined, t("checking_hint")));
    const reply = (await chrome.runtime.sendMessage({ type: "check", ad } satisfies CheckMessage)) as CheckReply;
    button.disabled = false;
    button.textContent = t("button_check");
    if (reply.ok) renderResult(panel, reply.result, ad);
    else renderError(panel, reply);
  });
}

/**
 * eBay shows the seller's description in an iframe on ebaydesc.com. Our small
 * script there (ebay-desc.ts) answers with the visible text; without an answer
 * within 1.5 s the check runs on title, subtitle and item specifics.
 */
function ebayDescription(): Promise<string | null> {
  const frame = document.querySelector<HTMLIFrameElement>("iframe#desc_ifr");
  let origin = "";
  try {
    origin = new URL(frame?.src ?? "").origin;
  } catch {
    return Promise.resolve(null);
  }
  if (!frame?.contentWindow || !/^https:\/\/(itm|vi\.vipr)\.ebaydesc\.com$/.test(origin)) return Promise.resolve(null);
  const nonce = crypto.randomUUID();
  return new Promise((resolve) => {
    const done = (text: string | null) => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
      resolve(text);
    };
    const onMessage = (e: MessageEvent) => {
      const data = e.data as { type?: unknown; nonce?: unknown; text?: unknown } | null;
      if (e.origin !== origin || data?.type !== DESC_REPLY || data.nonce !== nonce) return;
      done(typeof data.text === "string" && data.text.trim() ? data.text : null);
    };
    const timer = setTimeout(() => done(null), 1500);
    window.addEventListener("message", onMessage);
    frame.contentWindow?.postMessage({ type: DESC_REQUEST, nonce }, origin);
  });
}

/** Floating box for chat checks, created on first use. */
function chatBox(): { wrap: HTMLElement; panel: HTMLElement } {
  const existing = document.getElementById("anzeigencheck-chat")?.shadowRoot;
  if (existing) {
    return { wrap: existing.querySelector(".wrap") as HTMLElement, panel: existing.querySelector(".panel") as HTMLElement };
  }
  const host = el("div");
  host.id = "anzeigencheck-chat";
  const root = host.attachShadow({ mode: "open" });
  const wrap = el("div", "wrap float");
  const panel = el("div", "panel");
  panel.hidden = true;
  wrap.append(panel);
  root.append(el("style", undefined, STYLE), wrap);
  document.body.append(host);
  return { wrap, panel };
}

function showChatResult(text: string) {
  const { panel } = chatBox();
  panel.hidden = false;
  panel.replaceChildren();
  const head = el("div", "head");
  const close = el("button", "close", "×");
  close.type = "button";
  close.setAttribute("aria-label", t("close"));
  close.addEventListener("click", () => (panel.hidden = true));
  head.append(el("h4", undefined, t("chat_title")), close);
  panel.append(head);

  if (text.trim().length < 20) {
    panel.append(el("p", undefined, t("chat_select_hint")));
    return;
  }
  const result = evaluateChat(text);
  renderLevel(panel, result, "chat_no_findings");
  const links = extractLinks(text);
  if (links.length > 0) panel.append(linkButton(links));
  panel.append(el("div", "muted", t("chat_local")), el("div", "muted", t("disclaimer")));
  panel.append(aiButton(() => chatRequest(text, result.findings)));
}

let chatButtonMounted = false;

function mountChatButton() {
  if (chatButtonMounted) return;
  chatButtonMounted = true;
  const { wrap } = chatBox();
  const button = el("button", "go", t("chat_button"));
  button.type = "button";
  // mousedown would clear the user's selection before click fires
  button.addEventListener("mousedown", (e) => e.preventDefault());
  button.addEventListener("click", () => showChatResult(window.getSelection()?.toString() ?? ""));
  wrap.append(button);
}

chrome.runtime.onMessage.addListener((msg: ChatMessage) => {
  if (msg?.type === "chat") showChatResult(msg.text);
  return false;
});

/** Message pages where the floating "check chat" button appears (marked text works everywhere). */
const CHAT_PAGES = [
  /^https:\/\/www\.kleinanzeigen\.de\/m-nachrichten/,
  /^https:\/\/www\.vinted\.(de|at)\/inbox/,
  /^https:\/\/www\.ebay\.(de|at)\/mye\/myebay\/v2\/inbox/,
];

function mount() {
  if (listingPlatform(location.href)) mountListing();
  else document.getElementById("anzeigencheck-root")?.remove();
  if (CHAT_PAGES.some((p) => p.test(location.href))) mountChatButton();
}

mount();
// willhaben and Vinted render late and navigate without page loads; markup appears after this script
let lastUrl = "";
let tries = 0;
setInterval(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    tries = 0;
  }
  if (tries++ < 20) mount();
}, 1000);
