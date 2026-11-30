/**
 * Classifieds platforms the extension supports. One place for hosts, so the
 * API's input checks, the link rules and the extension agree.
 *
 * Image hosts stay narrow on purpose: the API only runs its paid reverse
 * image search for photos from these CDNs.
 */

export const PLATFORM_IDS = ["kleinanzeigen", "willhaben", "markt", "vinted", "ebay"] as const;
export type Platform = (typeof PLATFORM_IDS)[number];

type PlatformConfig = {
  /** Shown in texts, e.g. "willhaben". */
  name: string;
  listingHosts: string[];
  imageHost: RegExp;
};

export const PLATFORMS: Record<Platform, PlatformConfig> = {
  kleinanzeigen: {
    name: "Kleinanzeigen",
    listingHosts: ["www.kleinanzeigen.de", "kleinanzeigen.de"],
    imageHost: /^img\.kleinanzeigen\.de$/,
  },
  willhaben: {
    name: "willhaben",
    listingHosts: ["www.willhaben.at", "willhaben.at"],
    imageHost: /^cache\.willhaben\.at$/,
  },
  markt: {
    name: "markt.de",
    listingHosts: ["www.markt.de", "markt.de"],
    imageHost: /^imagecache\.markt\.de$/,
  },
  vinted: {
    name: "Vinted",
    listingHosts: ["www.vinted.de", "vinted.de", "www.vinted.at", "vinted.at"],
    imageHost: /^images\d*\.vinted\.net$/,
  },
  ebay: {
    name: "eBay",
    listingHosts: ["www.ebay.de", "ebay.de", "www.ebay.at", "ebay.at"],
    imageHost: /^i\.ebayimg\.com$/,
  },
};

/** Hosts of the platforms themselves: links there are not "external". */
export const OWN_HOSTS = /(^|\.)(kleinanzeigen\.de|willhaben\.at|markt\.de|vinted\.(de|at)|ebay\.(de|at|com))$/i;

export function isPlatformImage(platform: Platform, url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && PLATFORMS[platform].imageHost.test(u.hostname);
  } catch {
    return false;
  }
}

export function isPlatformListingUrl(platform: Platform, url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && PLATFORMS[platform].listingHosts.includes(u.hostname);
  } catch {
    return false;
  }
}
