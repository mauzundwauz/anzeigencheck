import { DESC_REPLY, DESC_REQUEST } from "./ebay-desc-protocol";

/**
 * Runs inside the eBay description iframe (ebaydesc.com). eBay shows the
 * seller's description there, on another host, so the content script on the
 * item page cannot read it. On request from the eBay item page this script
 * hands back the visible text, nothing else, and only to ebay.de/.at.
 */

const EBAY_ORIGIN = /^https:\/\/www\.ebay\.(de|at)$/;

window.addEventListener("message", (e: MessageEvent) => {
  const data = e.data as { type?: unknown; nonce?: unknown } | null;
  if (!EBAY_ORIGIN.test(e.origin) || data?.type !== DESC_REQUEST || typeof data.nonce !== "string") return;
  const text = (document.body?.innerText ?? "").trim().slice(0, 10_000);
  (e.source as Window | null)?.postMessage({ type: DESC_REPLY, nonce: data.nonce, text }, e.origin);
});
