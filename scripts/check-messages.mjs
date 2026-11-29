// Fails if de/en message files (web) or _locales (extension) have different keys.
import { readFileSync } from "node:fs";

const keys = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" && !("message" in v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

let failed = false;
for (const [a, b] of [
  ["messages/de.json", "messages/en.json"],
  ["extension/_locales/de/messages.json", "extension/_locales/en/messages.json"],
]) {
  const ka = new Set(keys(JSON.parse(readFileSync(a, "utf8"))));
  const kb = new Set(keys(JSON.parse(readFileSync(b, "utf8"))));
  for (const k of ka) if (!kb.has(k)) { console.error(`${b}: missing ${k}`); failed = true; }
  for (const k of kb) if (!ka.has(k)) { console.error(`${a}: missing ${k}`); failed = true; }
}
if (failed) process.exit(1);
console.log("messages ok");
