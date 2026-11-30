import { matchRules, TEXT_RULES, type Rule } from "./heuristics";
import { scoreFindings, sortFindings } from "./scoring";
import type { Finding, RiskLevel } from "./types";

/**
 * Checks a chat the user has marked on kleinanzeigen.de. Runs entirely in the
 * browser: the chat never leaves the device, so nothing needs redacting here.
 *
 * Chats show tricks that listings rarely do: fake "payment received" pages,
 * requests for card data or SMS codes, ID photos and overpayments. These come
 * mostly from fake buyers, so the rules work in both directions.
 *
 * Note: `\b` in JS regexes is ASCII-only, so words starting with an umlaut
 * must not sit right behind a `\b`.
 */

const CHAT_RULES: Rule[] = [
  {
    // "I already paid, click the link to receive your money" – fake "Sicher bezahlen" pages
    code: "fake_payment_confirmation",
    weight: 35,
    patterns: [
      /(\bgeld|\bzahlung|\bbetrag|überweisung)\b.{0,40}\b(zu\s+)?(erhalten|empfangen|freischalten|freigeben)\b/i,
      /(\bklick\w*|öffne\w*|\bfolge\w*|\bgeh\w*\s+auf)\s.{0,40}\blink\b/i,
    ],
  },
  {
    code: "sensitive_data_request",
    weight: 40,
    patterns: [
      /\b(kartennummer|kreditkarten\w*|karten-?daten|cvv|cvc|prüfnummer|sicherheitscode|ablaufdatum|pin)\b/i,
      /\b(sms|bestätigungs|verifizierungs|sicherheits)[-\s]?code\b/i,
      /\b(online-?banking|bank)[-\s]?(login|zugang|passwort)\b/i,
    ],
  },
  {
    code: "identity_request",
    weight: 25,
    patterns: [
      /\b(ausweis|personalausweis|perso|reisepass|führerschein)\w*\b.{0,40}\b(foto|bild|kopie|scan|schick|senden)/i,
      /\b(foto|bild|kopie|scan)\b.{0,30}\b(ausweis|personalausweis|perso|reisepass)\w*/i,
    ],
  },
  {
    code: "overpayment",
    weight: 30,
    patterns: [
      /\b(zu\s+viel|mehr)\s+(überwiesen|bezahlt|gezahlt|geschickt)\b/i,
      /(\bdifferenz|\brest|überschuss|\brestbetrag)\b.{0,40}\b(zurück|zurücküberweisen|erstatten)/i,
    ],
  },
];

/** Upper bound for the marked text; real chats are far shorter. */
export const MAX_CHAT_CHARS = 20_000;

export type ChatResult = { level: RiskLevel; score: number; findings: Finding[] };

export function evaluateChat(text: string): ChatResult {
  const input = text.slice(0, MAX_CHAT_CHARS);
  const findings = sortFindings([...matchRules(input, CHAT_RULES), ...matchRules(input, TEXT_RULES)]);
  return { ...scoreFindings(findings), findings };
}
