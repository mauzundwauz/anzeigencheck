import type { CheckResult, Finding, SearchHit } from "../../src/lib/check/types";
import type { CheckMessage, CheckReply, ConnectMessage } from "./background";
import { extractAd } from "./extract";

/**
 * Content script on kleinanzeigen.de listing pages: adds a "Check listing"
 * button and shows the result in a panel. Everything lives in a shadow root
 * so the page's CSS cannot break it; all text goes in via textContent.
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

function renderResult(panel: HTMLElement, r: CheckResult) {
  panel.replaceChildren();
  const level = el("div", `level ${r.level}`);
  level.append(el("span", "dot"), el("span", undefined, t(`level_${r.level}`)));
  panel.append(level);

  if (r.findings.length === 0) {
    panel.append(el("p", undefined, t("no_findings")));
  } else {
    const ul = el("ul");
    r.findings.forEach((f) => ul.append(el("li", undefined, findingText(f))));
    panel.append(ul);
  }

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

function mount() {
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

mount();
