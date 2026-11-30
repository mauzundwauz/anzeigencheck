import type { Finding } from "./types";

/**
 * Link check against Google Web Risk (the commercial Safe Browsing API).
 * Without WEB_RISK_API_KEY the check is skipped and nothing changes.
 *
 * Only scheme, host and path are looked up: query strings and fragments can
 * carry tokens or personal data and are dropped before anything leaves.
 */

const ENDPOINT = "https://webrisk.googleapis.com/v1/uris:search";
const THREAT_TYPES = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"];
export const MAX_LINKS = 5;
export const DANGEROUS_LINK_WEIGHT = 50;

const OWN_HOSTS = /(^|\.)kleinanzeigen\.de$/i;

/** Normalises a link to scheme://host/path, or null if it is not an external http(s) link. */
export function normalizeLink(raw: string): string | null {
  try {
    const url = new URL(raw.replace(/[).,;:!?»"']+$/, ""));
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (OWN_HOSTS.test(url.hostname)) return null;
    return `${url.protocol}//${url.hostname.toLowerCase()}${url.pathname}`;
  } catch {
    return null;
  }
}

/** External links in a text (listing description or chat), deduplicated, at most MAX_LINKS. */
export function extractLinks(text: string): string[] {
  const found = text.match(/https?:\/\/[^\s<>"]+/gi) ?? [];
  const links = found.map(normalizeLink).filter((l): l is string => l !== null);
  return [...new Set(links)].slice(0, MAX_LINKS);
}

export type LinkVerdict = { url: string; host: string; threats: string[] };
export type LinkCheck = { status: "ok" | "skipped" | "error"; dangerous: LinkVerdict[] };

export async function checkLinks(links: string[], apiKey: string | undefined, fetchImpl: typeof fetch = fetch): Promise<LinkCheck> {
  if (links.length === 0 || !apiKey) return { status: "skipped", dangerous: [] };
  try {
    const verdicts = await Promise.all(
      links.slice(0, MAX_LINKS).map(async (url): Promise<LinkVerdict | null> => {
        const params = new URLSearchParams({ uri: url, key: apiKey });
        for (const t of THREAT_TYPES) params.append("threatTypes", t);
        const res = await fetchImpl(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(5_000) });
        if (!res.ok) {
          // Google's error reason (e.g. PERMISSION_DENIED, API_KEY_INVALID); never contains the key
          const err = (await res.json().catch(() => null)) as { error?: { status?: string; message?: string } } | null;
          throw new Error(`web risk ${res.status} ${err?.error?.status ?? ""} ${err?.error?.message?.slice(0, 200) ?? ""}`.trim());
        }
        const body = (await res.json()) as { threat?: { threatTypes?: string[] } };
        const threats = body.threat?.threatTypes ?? [];
        return threats.length ? { url, host: new URL(url).hostname, threats } : null;
      }),
    );
    return { status: "ok", dangerous: verdicts.filter((v): v is LinkVerdict => v !== null) };
  } catch (error) {
    // only status and Google's reason are logged, never the links or the key
    console.warn(error instanceof Error ? error.message.replaceAll(apiKey, "[key]") : "web risk failed");
    return { status: "error", dangerous: [] };
  }
}

export function linkFindings(check: LinkCheck): Finding[] {
  const first = check.dangerous[0];
  return first ? [{ code: "dangerous_link", weight: DANGEROUS_LINK_WEIGHT, params: { host: first.host } }] : [];
}
