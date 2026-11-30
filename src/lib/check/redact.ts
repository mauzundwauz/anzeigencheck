/**
 * Removes personal data from listing or chat text before it leaves the
 * browser for the AI analysis. Runs in the extension; the API never sees
 * the original. Scam signals survive: "[TELEFON]" still shows that a number
 * was given, and link hosts stay (they are what the analysis needs), only
 * their paths and query strings go, as those can carry tokens or names.
 *
 * Names cannot be found reliably by pattern, so known names (the seller name
 * shown on the page) are passed in, and typical introductions and sign-offs
 * are caught. `\b` is ASCII-only in JS, so name classes spell out umlauts.
 */

const NAME = "[A-ZÄÖÜ][a-zäöüß]+(?:[-\\s][A-ZÄÖÜ][a-zäöüß]+)?";

const RULES: Array<[RegExp, string]> = [
  // IBAN: DE + 20 digits, also with spaces; other countries 15–32 chars
  [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/g, "[IBAN]"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[E-MAIL]"],
  // keep the host of links, drop path and query
  [/\b(https?:\/\/[^\s/?#]+)[^\s]*/gi, "$1/…"],
  [/(?:\+|00)\d{2}[\s\d/()-]{7,}\d|\b0\d{2,4}[\s/-]?\d{3,}[\s\d/-]*\d/g, "[TELEFON]"],
  // street + house number
  [/\b[A-ZÄÖÜ][\wäöüß.-]*(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)\s*\d+\s?[a-z]?\b/g, "[ADRESSE]"],
  [/\b(?:[A-ZÄÖÜ][\wäöüß-]*\s+)(?:Straße|Strasse|Str\.|Weg|Allee|Platz|Gasse|Ring|Damm)\s*\d+\s?[a-z]?\b/g, "[ADRESSE]"],
  // postcode + town
  [new RegExp(`\\b\\d{5}\\s+${NAME}`, "g"), "[ORT]"],
  // introductions and sign-offs
  [new RegExp(`\\b(mein name ist|ich heiße|ich heisse|ich bin der|ich bin die|my name is)\\s+${NAME}`, "gi"), "$1 [NAME]"],
  [new RegExp(`(\\b(?:gruß|grüße|grüsse|lg|vg|mfg|viele grüße|liebe grüße|beste grüße|danke|regards|cheers)[,!.]?\\s*\\n?\\s*)${NAME}(?=\\s*$|\\s*\\n)`, "gim"), "$1[NAME]"],
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactPII(text: string, knownNames: Array<string | null | undefined> = []): string {
  let out = text;
  for (const name of knownNames) {
    const parts = (name ?? "").split(/\s+/).filter((p) => p.length >= 3);
    for (const part of [name ?? "", ...parts]) {
      if (part.trim().length < 3) continue;
      out = out.replace(new RegExp(`(?<![\\wäöüßÄÖÜ])${escapeRegExp(part.trim())}(?![\\wäöüßÄÖÜ])`, "gi"), "[NAME]");
    }
  }
  for (const [pattern, replacement] of RULES) out = out.replace(pattern, replacement);
  return out;
}
