import type { CheckResult, Finding, SearchHit } from "../../src/lib/check/types";
import { evaluateChat } from "../../src/lib/check/chat";
import type { ChatMessage, CheckMessage, CheckReply, ConnectMessage } from "./background";
import { extractAd } from "./extract";

/**
 * Content script on kleinanzeigen.de. On listing pages it adds a "Check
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
  const sub = p.count ?? p.days ?? p.host;
  return t(`finding_${f.code}`, sub === undefined ? undefined : [String(sub)]);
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

function connectLink(key: string): HTMLElement {
  const b = el("button", "link", t(key));
  b.type = "button";
  b.addEventListener("click", () => void chrome.runtime.sendMessage({ type: "connect" } satisfies ConnectMessage));
  return b;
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

function renderResult(panel: HTMLElement, r: CheckResult) {
  panel.replaceChildren();
  renderLevel(panel, r, "no_findings");

  const img = hitList(t("image_matches"), r.imageMatches);
  const txt = hitList(t("text_matches"), r.textMatches);
  if (img) panel.append(img);
  if (txt) panel.append(txt);

  const notes: string[] = [];
  if (r.providers.reverseImage !== "ok") notes.push(t("provider_image_missing"));
  if (r.providers.textMatch !== "ok") notes.push(t("provider_text_missing"));
  const pro = r.usage.plan === "pro";
  if (!pro) notes.push(t("remaining", [String(r.usage.remaining), String(r.usage.limit)]));
  notes.push(t("disclaimer"));
  if (pro) panel.append(el("div", "muted pro", t("plan_pro")));
  notes.forEach((n) => panel.append(el("div", "muted", n)));
  if (!pro) panel.append(connectLink("connect_account"));
}

function renderError(panel: HTMLElement, reply: Extract<CheckReply, { ok: false }>) {
  panel.replaceChildren(el("p", undefined, t(`error_${reply.error}`, reply.limit ? [String(reply.limit)] : undefined)));
  if (reply.error === "limit_reached") panel.append(connectLink("connect_pro"));
}

function mountListing() {
  if (document.getElementById("anzeigencheck-root")) return;
  const anchor = document.querySelector("#viewad-title")?.closest("section, div") ?? document.querySelector("#viewad-main");
  if (!anchor) return;

  const host = el("div");
  host.id = "anzeigencheck-root";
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
    if (reply.ok) renderResult(panel, reply.result);
    else renderError(panel, reply);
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
  renderLevel(panel, evaluateChat(text), "chat_no_findings");
  panel.append(el("div", "muted", t("chat_local")), el("div", "muted", t("disclaimer")));
}

function mountChatButton() {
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

if (location.pathname.startsWith("/s-anzeige/")) mountListing();
if (location.pathname.startsWith("/m-nachrichten")) mountChatButton();
