import type { LinksMessage, LinksReply } from "./background";
import type { ShopMessage, ShopStatus } from "./shops";

/** Toolbar popup: is the shop in the current tab on the fake-shop list? */

const FAKESHOP_FINDER = "https://www.verbraucherzentrale.de/fakeshopfinder-71560";
const t = (key: string, subs?: string | string[]) => chrome.i18n.getMessage(key, subs) || key;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, txt?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  return e;
}

function date(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString(chrome.i18n.getUILanguage()) : "–";
}

function renderStatus(status: ShopStatus) {
  const box = $("status");
  box.className = "box";
  box.replaceChildren();
  if (status.kind === "listed") {
    const { match } = status;
    box.classList.add("listed");
    const risky = match.source.kind === "risky";
    box.append(el("strong", t(risky ? "shop_warning_title_risky" : "shop_warning_title")));
    box.append(el("p", t(risky ? "shop_listed_risky" : "shop_listed", [match.domain, match.source.name])));
    if (match.listedOn) box.append(el("p", t("shop_listed_on", [date(match.listedOn)])));
    box.append(el("p", t("shop_advice")));
    if (match.source.url) {
      const a = el("a", t("shop_source_link", [match.source.name]));
      a.href = match.source.url;
      a.target = "_blank";
      a.rel = "noopener";
      box.append(a);
    }
  } else if (status.kind === "not_listed") {
    box.append(el("p", t("shop_not_listed", [status.domain])));
    box.append(el("p", t("shop_not_listed_hint", [String(status.listSize), date(status.listDate)])));
    box.querySelectorAll("p")[1]?.classList.add("muted");
  } else if (status.kind === "no_list") {
    box.append(el("p", t("shop_no_list")));
  } else {
    box.append(el("p", t("shop_no_shop")));
  }
}

async function main() {
  for (const node of document.querySelectorAll<HTMLElement>("[data-i18n]")) node.textContent = t(node.dataset.i18n ?? "");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ?? "";
  const status = (await chrome.runtime.sendMessage({ type: "shop", url } satisfies ShopMessage)) as ShopStatus;
  renderStatus(status);

  const domain = status.kind === "listed" ? status.match.domain : status.kind === "not_listed" ? status.domain : null;
  if (domain) {
    $("actions").hidden = false;
    const result = $("webrisk-result");
    // only https://<domain>/ goes out, never the page the user is on
    $("webrisk").addEventListener("click", async () => {
      result.textContent = t("links_running");
      const reply = (await chrome.runtime.sendMessage({ type: "links", urls: [`https://${domain}/`] } satisfies LinksMessage)) as LinksReply;
      if (!reply.ok) result.textContent = t(`links_error_${reply.error}`, reply.limit ? [String(reply.limit)] : undefined);
      else if (reply.dangerous.length) result.textContent = t("finding_dangerous_link", [domain]);
      else result.textContent = t("shop_webrisk_clean");
    });
    $("vz").addEventListener("click", async () => {
      await navigator.clipboard.writeText(`https://${domain}`).catch(() => undefined);
      await chrome.tabs.create({ url: FAKESHOP_FINDER });
    });
  }

  const auto = $<HTMLInputElement>("auto");
  auto.checked = await chrome.permissions.contains({ permissions: ["tabs"] });
  auto.addEventListener("change", async () => {
    auto.checked = auto.checked
      ? await chrome.permissions.request({ permissions: ["tabs"] })
      : !(await chrome.permissions.remove({ permissions: ["tabs"] }));
  });
}

void main();
