/**
 * The website's connect page. The device id goes in the URL fragment so it
 * never reaches server logs; the page links it to the signed-in account.
 */
export function connectUrl(base: string, id: string, uiLanguage: string): string {
  return `${base}/${localeOf(uiLanguage)}/connect#device=${encodeURIComponent(id)}`;
}

/** Account page section where a single AI analysis (1,99 €) is bought; works for devices linked to the account. */
export function creditUrl(base: string, uiLanguage: string): string {
  return `${base}/${localeOf(uiLanguage)}/account#einzelanalyse`;
}

function localeOf(uiLanguage: string): "de" | "en" {
  return uiLanguage.toLowerCase().startsWith("de") ? "de" : "en";
}
