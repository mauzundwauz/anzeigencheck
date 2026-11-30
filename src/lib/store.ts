/** Chrome Web Store link once the extension is published; until then null. */
export function chromeStoreUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_CHROME_STORE_URL?.trim();
  return url && url.startsWith("https://") ? url : null;
}
