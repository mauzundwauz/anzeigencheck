/** Chrome Web Store link once the extension is published; until then null. */
export function chromeStoreUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_CHROME_STORE_URL?.trim();
  return url && url.startsWith("https://") ? url : null;
}

const DEFAULT_CONTACT_EMAIL = "hallo@anzeigenlupe.de";

/** Public contact address for the site (also in the imprint); NEXT_PUBLIC_CONTACT_EMAIL overrides it. */
export function contactEmail(): string {
  const mail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return mail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? mail : DEFAULT_CONTACT_EMAIL;
}
