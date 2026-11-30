/**
 * The website's connect page. The device id goes in the URL fragment so it
 * never reaches server logs; the page links it to the signed-in account.
 */
export function connectUrl(base: string, id: string, uiLanguage: string): string {
  const locale = uiLanguage.toLowerCase().startsWith("de") ? "de" : "en";
  return `${base}/${locale}/connect#device=${encodeURIComponent(id)}`;
}
