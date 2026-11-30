import type { AdSnapshot, Finding } from "./types";

/**
 * Text and metadata patterns that show up again and again in scam listings
 * on German classifieds. Each rule is cheap, runs without any API and gives
 * a finding with a weight; `scoreFindings` turns weights into a level.
 *
 * Weights are a first guess and get tuned with real cases.
 */

export type Rule = {
  code: Finding["code"];
  weight: number;
  patterns: RegExp[];
};

export const TEXT_RULES: Rule[] = [
  {
    code: "off_platform_contact",
    weight: 20,
    patterns: [
      /\bwhats\s?app\b/i,
      /\btelegram\b/i,
      /\bsignal\b.{0,20}\b(schreib|kontakt|nachricht)/i,
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
      // phone numbers: +49…, 0049…, 01xx… with at least 9 digits overall
      /(?:\+|00)\d{2}[\s\d/-]{8,}|\b01\d{2}[\s/-]?\d{3}[\s\d/-]{3,}/,
    ],
  },
  {
    code: "friends_payment",
    weight: 30,
    patterns: [
      /paypal\s*(an\s*)?(freunde|friends|f\s*&\s*f|familie)/i,
      /\bfreunde\s*(und|&)\s*familie\b/i,
    ],
  },
  {
    code: "off_platform_payment",
    weight: 25,
    patterns: [
      /western\s*union/i,
      /moneygram/i,
      /\b(paysafe|amazon|apple|google\s*play|steam|itunes|xbox|playstation|psn)[-\s]?(karte|card|gutschein|guthaben)/i,
      /\bkrypto|bitcoin|\busdt\b/i,
    ],
  },
  {
    code: "advance_payment",
    weight: 20,
    patterns: [
      /\b(nur|ausschlie(ss|ß)lich)\s+(per\s+)?(vor)?(überweisung|vorkasse)/i,
      /\bvorkasse\b/i,
      /\banzahlung\b/i,
    ],
  },
  {
    code: "urgency",
    weight: 10,
    patterns: [
      /\b(muss|soll)\s+(heute|schnell|dringend)\s+weg/i,
      /\bnur\s+heute\b/i,
      /\bwer\s+zuerst\s+(zahlt|überweist)/i,
      /\bumzug\s+ins\s+ausland\b/i,
    ],
  },
  {
    code: "phishing_link",
    weight: 35,
    patterns: [
      // links in listing texts are unusual; payment "confirmation" links are the classic
      /https?:\/\/(?!(www\.)?(kleinanzeigen\.de|willhaben\.at|markt\.de|vinted\.(de|at))(?:[/:?#\s]|$))[^\s]+/i,
      /\b(bit\.ly|tinyurl|t\.me|wa\.me)\//i,
    ],
  },
  {
    code: "foreign_seller_story",
    weight: 15,
    patterns: [
      /\b(bin|lebe|wohne|arbeite)\s+(gerade|zur\s+zeit|derzeit|momentan)?\s*(im|in)\s+(ausland|spanien|england|frankreich|italien|polen|rumänien)/i,
      /\b(montage|soldat|bohrinsel)\b/i,
      /\bversand\s+(per|über|mit)\s+(dhl|dpd|ups)\s+(express\s+)?(aus|von)\s+(dem\s+)?ausland/i,
    ],
  },
  {
    // "my courier/shipping company picks it up and brings the money" – classic for buyers and sellers
    code: "courier_story",
    weight: 20,
    patterns: [
      /\b(mein|ein|unser|der)\s+(kurier|kurierdienst|spediteur|fahrer|transportunternehmen|spedition)\b/i,
      /\b(kurier|spedition|spediteur)\w*\s+(holt|abholt|bringt|kommt|liefert)/i,
      /\b(dhl|dpd|ups|hermes|gls)\s+(holt|abholt|bringt\s+das\s+geld|bezahlt)/i,
      /(\bper|über|\bmit)\s+(kurier|spedition)\b/i,
    ],
  },
];

/** Lowers the score: with pickup and cash there is no money to lose before seeing the item. */
export const PICKUP_CASH_WEIGHT = -20;
const PICKUP_ONLY = /\b(?:nur|ausschlie(?:ß|ss)lich)\s+(?:persönliche\s+|die\s+)?(?:selbst)?abholung|\bnur\s+(?:zur\s+)?(?:selbst)?abholen|\bkein(?:en)?\s+versand/i;
const CASH = /\bbar(?:zahlung|geld)?\b|\bcash\b/i;
const PAYMENT_RISKS = new Set<Finding["code"]>([
  "advance_payment",
  "friends_payment",
  "off_platform_payment",
  "off_platform_contact",
  "courier_story",
  "foreign_seller_story",
]);

/** Price above which missing pickup or a fresh account becomes suspicious. */
export const EXPENSIVE_EUR = 200;
const NEW_ACCOUNT_DAYS = 60;

/** One finding per rule whose patterns match anywhere in `text`. */
export function matchRules(text: string, rules: Rule[] = TEXT_RULES): Finding[] {
  return rules.filter((rule) => rule.patterns.some((p) => p.test(text))).map((rule) => ({ code: rule.code, weight: rule.weight }));
}

export function evaluateHeuristics(ad: AdSnapshot, today: Date = new Date()): Finding[] {
  const findings = matchRules(`${ad.title}\n${ad.description}`);

  const expensive = ad.price !== null && ad.price >= EXPENSIVE_EUR;

  if (expensive && !ad.seller.isCommercial && ad.seller.activeSince) {
    const since = new Date(`${ad.seller.activeSince}T00:00:00Z`);
    const days = Math.floor((today.getTime() - since.getTime()) / 86_400_000);
    if (days >= 0 && days < NEW_ACCOUNT_DAYS) {
      findings.push({ code: "new_seller_expensive", weight: 20, params: { days } });
    }
  }

  if (expensive && ad.shippingOnly) {
    findings.push({ code: "shipping_only_expensive", weight: 10 });
  }

  // Pickup with cash after inspection rules out the classic prepayment scam,
  // unless the text also pushes payment or contact elsewhere.
  const text = `${ad.title}\n${ad.description}`;
  if (!ad.shippingOnly && PICKUP_ONLY.test(text) && CASH.test(text) && !findings.some((f) => PAYMENT_RISKS.has(f.code))) {
    findings.push({ code: "pickup_cash_only", weight: PICKUP_CASH_WEIGHT });
  }

  return findings;
}
