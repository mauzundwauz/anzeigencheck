/**
 * Consent to an immediate start before the withdrawal period ends
 * (§ 356 Abs. 4/5 BGB). The checkbox on /account is required in the
 * browser and checked again on the server; the version of the texts the
 * customer agreed to travels with the Stripe metadata and is repeated in
 * the contract confirmation e-mail.
 */
export const LEGAL_VERSION = "2026-11-30";

export function hasConsent(form: FormData | null): boolean {
  return form?.get("consent") === "1";
}

/** Stripe metadata for a purchase: what was agreed to, in which language. */
export function consentMetadata(locale: "de" | "en"): Record<string, string> {
  return { consent: "immediate_start", consent_version: LEGAL_VERSION, locale };
}
