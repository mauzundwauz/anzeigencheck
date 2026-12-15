import { matchShop, shopDomain, type ShopListPayload, type ShopMatch } from "../../src/lib/shops/domain";

/**
 * Fake-shop warning. The list (hashes + sources) is downloaded from
 * /api/shops and kept in chrome.storage.local; matching happens here, so the
 * visited address never leaves the browser.
 *
 * Two ways in:
 * - the popup asks for the current tab (activeTab, only when the user clicks
 *   the toolbar icon), and
 * - "warn automatically" (opt-in, optional "tabs" permission) checks every
 *   page the user opens and shows a badge and a notification on a hit.
 */

declare const __API_BASE_URL__: string;

const SYNC_ALARM = "shop-list-sync";
const SYNC_MINUTES = 6 * 60;

export type ShopStatus =
  | { kind: "listed"; match: ShopMatch }
  | { kind: "not_listed"; domain: string; listSize: number; listDate: string | null }
  | { kind: "no_shop" }
  | { kind: "no_list" };

/** Popup -> background: look up the shop in the current tab. */
export type ShopMessage = { type: "shop"; url: string };

async function storedList(): Promise<ShopListPayload | null> {
  const { shopList } = await chrome.storage.local.get("shopList");
  return shopList && typeof shopList === "object" && (shopList as ShopListPayload).version === 1 ? (shopList as ShopListPayload) : null;
}

export async function syncShopList(): Promise<void> {
  try {
    const res = await fetch(`${__API_BASE_URL__}/api/shops`);
    if (!res.ok) return;
    const list = (await res.json()) as ShopListPayload;
    if (list.version !== 1 || !Array.isArray(list.entries)) return;
    await chrome.storage.local.set({ shopList: list });
  } catch {
    // offline: keep the last list
  }
}

export async function shopStatus(url: string): Promise<ShopStatus> {
  const domain = shopDomain(url);
  if (!domain || !/^https?:/i.test(url)) return { kind: "no_shop" };
  const list = await storedList();
  if (!list) return { kind: "no_list" };
  const match = await matchShop(domain, list);
  if (match) return { kind: "listed", match };
  return { kind: "not_listed", domain, listSize: list.entries.length, listDate: list.generatedAt };
}

export async function autoWarnEnabled(): Promise<boolean> {
  return chrome.permissions.contains({ permissions: ["tabs"] });
}

async function warnTab(tabId: number, url: string): Promise<void> {
  const status = await shopStatus(url);
  if (status.kind !== "listed") {
    await chrome.action.setBadgeText({ tabId, text: "" });
    return;
  }
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#c62828" });
  await chrome.action.setBadgeText({ tabId, text: "!" });
  // one notification per shop and browser session
  const key = `warned:${status.match.domain}`;
  const seen = await chrome.storage.session.get(key);
  if (seen[key]) return;
  await chrome.storage.session.set({ [key]: true });
  const risky = status.match.source.kind === "risky";
  chrome.notifications.create(`shop:${tabId}`, {
    type: "basic",
    iconUrl: "icons/icon-128.png",
    title: chrome.i18n.getMessage(risky ? "shop_notify_title_risky" : "shop_notify_title"),
    message: chrome.i18n.getMessage(risky ? "shop_listed_risky" : "shop_listed", [status.match.domain, status.match.source.name]),
    priority: 2,
  });
}

export function registerShopWarning(): void {
  chrome.runtime.onInstalled.addListener(() => {
    void syncShopList();
    void chrome.alarms.create(SYNC_ALARM, { periodInMinutes: SYNC_MINUTES });
  });
  chrome.runtime.onStartup.addListener(() => void syncShopList());
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === SYNC_ALARM) void syncShopList();
  });
  // Without the optional "tabs" permission changeInfo has no url, so nothing happens.
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.url) void warnTab(tabId, changeInfo.url);
  });
  // A click on the notification brings the shop's tab to the front (the badge is on it).
  chrome.notifications.onClicked.addListener((id) => {
    const tabId = Number(id.replace(/^shop:/, ""));
    if (id.startsWith("shop:") && Number.isInteger(tabId)) void chrome.tabs.update(tabId, { active: true });
    chrome.notifications.clear(id);
  });
}
