// Builds the extension into extension/dist (load unpacked in chrome://extensions).
// API_BASE_URL decides which backend the extension talks to.
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "dist");
// Product name lives only here (and docs/store); PRODUCT_NAME overrides it.
const productName = process.env.PRODUCT_NAME ?? "Anzeigenlupe";
const api = (process.env.API_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: {
    content: join(here, "src/content.ts"),
    background: join(here, "src/background.ts"),
    "ebay-desc": join(here, "src/ebay-desc.ts"),
    popup: join(here, "src/popup.ts"),
  },
  outdir: out,
  bundle: true,
  format: "iife", // content scripts cannot be ES modules
  target: "chrome120",
  minify: process.env.NODE_ENV === "production",
  define: { __API_BASE_URL__: JSON.stringify(api) },
});

const manifest = readFileSync(join(here, "manifest.json"), "utf8").replace("__API_ORIGIN__", new URL(api).origin);
writeFileSync(join(out, "manifest.json"), manifest);
cpSync(join(here, "popup.html"), join(out, "popup.html"));
for (const lang of ["de", "en"]) {
  mkdirSync(join(out, "_locales", lang), { recursive: true });
  const messages = readFileSync(join(here, "_locales", lang, "messages.json"), "utf8").replaceAll("{{PRODUCT_NAME}}", productName);
  writeFileSync(join(out, "_locales", lang, "messages.json"), messages);
}
mkdirSync(join(out, "icons"));
for (const size of [16, 32, 48, 128]) cpSync(join(here, `icons/icon-${size}.png`), join(out, `icons/icon-${size}.png`));
console.log(`${productName} built for ${api} -> ${out}`);
