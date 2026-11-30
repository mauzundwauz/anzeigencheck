/** Chrome Web Store link once the extension is published; until then null. */
export function chromeStoreUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_CHROME_STORE_URL?.trim();
  return url && url.startsWith("https://") ? url : null;
}

/** Public contact address for the site; until set, contact links go to the imprint. */
export function contactEmail(): string | null {
  const mail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return mail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? mail : null;
}
