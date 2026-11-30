import type { AdSnapshot, CheckResult } from "../../src/lib/check/types";
import { connectUrl } from "./connect";

/**
 * Service worker: owns the device id and talks to the API, so the content
 * script never needs network access of its own (and no CORS on the API).
 */

declare const __API_BASE_URL__: string;

export type CheckMessage = { type: "check"; ad: AdSnapshot };
export type ConnectMessage = { type: "connect" };
export type CheckReply =
  | { ok: true; result: CheckResult }
  | { ok: false; error: "limit_reached" | "invalid_request" | "network" | "unavailable"; limit?: number };

async function deviceId(): Promise<string> {
  const { deviceId: stored } = await chrome.storage.local.get("deviceId");
  if (typeof stored === "string") return stored;
  const id = crypto.randomUUID();
  await chrome.storage.local.set({ deviceId: id });
  return id;
}

async function check(ad: AdSnapshot): Promise<CheckReply> {
  try {
    const res = await fetch(`${__API_BASE_URL__}/api/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: await deviceId(), ad }),
    });
    if (res.status === 429) {
      const body = (await res.json()) as { limit?: number };
      return { ok: false, error: "limit_reached", limit: body.limit };
    }
    if (res.status === 400) return { ok: false, error: "invalid_request" };
    if (!res.ok) return { ok: false, error: "unavailable" };
    return { ok: true, result: (await res.json()) as CheckResult };
  } catch {
    return { ok: false, error: "network" };
  }
}

async function connect(): Promise<void> {
  await chrome.tabs.create({ url: connectUrl(__API_BASE_URL__, await deviceId(), chrome.i18n.getUILanguage()) });
}

chrome.runtime.onMessage.addListener((msg: CheckMessage | ConnectMessage, _sender, sendResponse) => {
  if (msg?.type === "connect") {
    connect().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type !== "check") return false;
  check(msg.ad).then(sendResponse);
  return true; // async response
});
