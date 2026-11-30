// Renders the Chrome Web Store assets into docs/store/:
//   promo tiles (440x280) and screenshots (1280x800), German and English.
// The product name is not final, so it comes from PRODUCT_NAME:
//   PRODUCT_NAME=Anzeigenlupe npm run ext:build && PRODUCT_NAME=Anzeigenlupe node scripts/store/assets.mjs
// Needs Playwright with Chromium (not a project dependency; preinstalled in the agent environment).
// The API is mocked, the listing is a neutral demo page (scripts/store/demo.html).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Playwright is resolved like `require` so a globally installed copy works too.
const { chromium } = createRequire(import.meta.url)("playwright");
const self = fileURLToPath(import.meta.url);
const here = path.dirname(self);
const root = path.join(here, "../..");
const ext = path.join(root, "extension/dist");
const out = path.join(root, "docs/store");
const name = process.env.PRODUCT_NAME ?? "Anzeigencheck";
const tpl = fs.readFileSync(path.join(here, "demo.html"), "utf8");
const icon = fs.readFileSync(path.join(root, "extension/icons/icon.svg"), "utf8").replace("<svg ", '<svg width="120" height="120" ');
const taglines = { de: "Kleinanzeigen mit einem Klick auf Betrug prüfen", en: "Check classified ads for scams in one click" };

const scenes = [
 { name: '1-hohes-risiko', title: 'iPhone 15 Pro 256GB Titan – neu', price: '650 €', seller: 'Max', since: '20.11.2026', ship: 'Nur Versand',
   desc: 'Verkaufe mein neues iPhone 15 Pro, originalverpackt mit Rechnung.\nZahlung nur per PayPal Freunde, bitte per WhatsApp melden.\nIch arbeite gerade in Spanien, Versand per DHL.',
   status: 200, body: { level: 'high', score: 100, findings: [
     { code: 'image_found_on_shop', weight: 30, params: { count: 2, host: 'amazon.de' } },
     { code: 'friends_payment', weight: 30 }, { code: 'off_platform_contact', weight: 20 },
     { code: 'new_seller_expensive', weight: 20, params: { days: 10 } }, { code: 'foreign_seller_story', weight: 15 }],
     imageMatches: [{ title: 'Apple iPhone 15 Pro 256 GB Titan Natur', url: 'https://www.amazon.de/dp/B0CHX1W1XY', source: 'Amazon.de' }],
     textMatches: [], providers: { reverseImage: 'ok', textMatch: 'ok' }, usage: { remaining: 2, limit: 3 } } },
 { name: '2-unauffaellig', title: 'Rennrad Carbon RH 56', price: '900 € VB', seller: 'Eva', since: '01.05.2018', ship: 'Abholung',
   desc: 'Gut gepflegtes Rennrad, wurde nur bei schönem Wetter gefahren und immer trocken gelagert.\nAbholung in Köln, gerne Probefahrt.',
   status: 200, body: { level: 'low', score: 0, findings: [], imageMatches: [], textMatches: [], providers: { reverseImage: 'ok', textMatch: 'ok' }, usage: { remaining: 1, limit: 3 } } },
 { name: '3-limit-pro', title: 'PlayStation 5 mit 2 Controllern', price: '380 €', seller: 'Jonas', since: '12.03.2020', ship: 'Versand möglich',
   desc: 'PS5 Disc-Version, läuft einwandfrei. Zwei Controller und Ladestation dabei.',
   status: 429, body: { error: 'limit_reached', limit: 3 } },
];

async function tiles() {
  const b = await chromium.launch();
  for (const [lang, tag] of Object.entries(taglines)) {
    const p = await b.newPage({ viewport: { width: 440, height: 280 }, deviceScaleFactor: 1 });
    await p.setContent(
      `<html><body style="margin:0;width:440px;height:280px;background:#f4f7f5;display:flex;align-items:center;gap:22px;padding:0 34px;box-sizing:border-box;font-family:system-ui,sans-serif">${icon}<div><div style="font-size:30px;font-weight:800;color:#0f3d27">${name}</div><div style="font-size:17px;color:#2b4a3a;margin-top:8px;line-height:1.35">${tag}</div></div></body></html>`,
    );
    await p.screenshot({ path: path.join(out, `promo-${lang}-440x280.png`) });
  }
  await b.close();
}

async function screenshots(lang) {
  fs.mkdirSync(path.join(out, "screenshots"), { recursive: true });
  for (const s of scenes) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "store-"));
    const ctx = await chromium.launchPersistentContext(dir, {
      channel: "chromium",
      headless: true,
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
      locale: lang,
      args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, `--lang=${lang}`],
    });
    await ctx.route("**/api/check", (r) => r.fulfill({ status: s.status, contentType: "application/json", body: JSON.stringify(s.body) }));
    await ctx.route("https://img.kleinanzeigen.de/**", (r) => r.fulfill({ status: 204 }));
    const html = tpl
      .replace("__TITLE__", s.title).replace("__PRICE__", s.price).replace("__SELLER__", s.seller)
      .replace("__SINCE__", s.since).replace("__SHIP__", s.ship).replace("__DESC__", s.desc);
    await ctx.route("https://www.kleinanzeigen.de/s-anzeige/**", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    if (ctx.serviceWorkers().length === 0) await ctx.waitForEvent("serviceworker");
    const page = await ctx.newPage();
    await page.goto("https://www.kleinanzeigen.de/s-anzeige/demo/2912345678-173-1");
    await page.locator("#anzeigencheck-root button.go").click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, "screenshots", `${lang}-${s.name}.png`) });
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  await tiles();
  // Chromium picks the extension UI language from the process locale.
  const lang = process.env.STORE_LANG;
  if (lang) return screenshots(lang);
  for (const l of ["de", "en"]) execFileSync(process.execPath, [self], { stdio: "inherit", env: { ...process.env, STORE_LANG: l, LANGUAGE: l, LANG: `${l}_DE.UTF-8` } });
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
