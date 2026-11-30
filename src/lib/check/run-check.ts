import { EXPENSIVE_EUR, evaluateHeuristics } from "./heuristics";
import {
  adPlace,
  imageFindings,
  pickSearchPhrase,
  relevantImageHits,
  textFindings,
  verifiedTextHits,
  withoutOwnListing,
} from "./matches";
import { samePhotoHits } from "./photo-compare";
import { exactTextSearch, marketPrices, reverseImageSearch } from "./providers";
import { priceFindings, priceQuery } from "./price";
import { scoreFindings, sortFindings } from "./scoring";
import type { AdSnapshot, CheckResult, SearchHit } from "./types";
import { checkLinks, extractLinks, linkFindings } from "./webrisk";

export type CheckDeps = {
  serpApiKey: string | undefined;
  webRiskApiKey?: string;
  fetchImpl?: typeof fetch;
  today?: Date;
};

/**
 * Runs all checks for one listing. Search providers run in parallel and may
 * fail independently; the result then says which ones were missing.
 * The snapshot only lives for this call — nothing is persisted.
 */
/** Snippets and thumbnails are third-party data and only needed for verification; they are not sent back. */
const publicHit = ({ title, url, source }: SearchHit): SearchHit => ({ title, url, source });

export async function runCheck(ad: AdSnapshot, deps: CheckDeps): Promise<Omit<CheckResult, "usage">> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const phrase = pickSearchPhrase(ad.description);

  // one extra paid search, so only where it matters: expensive items from private eBay sellers
  const comparePrice = ad.platform === "ebay" && !ad.seller.isCommercial && ad.price !== null && ad.price >= EXPENSIVE_EUR;

  const [image, text, links, market] = await Promise.all([
    reverseImageSearch(ad.imageUrls[0], deps.serpApiKey, fetchImpl),
    exactTextSearch(phrase, deps.serpApiKey, fetchImpl),
    checkLinks(extractLinks(`${ad.title}\n${ad.description}`), deps.webRiskApiKey, fetchImpl),
    comparePrice ? marketPrices(priceQuery(ad.title), deps.serpApiKey, fetchImpl) : null,
  ]);

  const candidates = withoutOwnListing(relevantImageHits(image.hits), ad.url, ad.adId);
  const imageMatches = (await samePhotoHits(ad.imageUrls[0], candidates, fetchImpl)).map(publicHit);
  const textMatches = withoutOwnListing(verifiedTextHits(text.hits, phrase), ad.url, ad.adId).map(publicHit);

  const place = adPlace(ad);
  const findings = sortFindings([
    ...evaluateHeuristics(ad, deps.today),
    ...imageFindings(imageMatches, ad.seller.isCommercial, place),
    ...textFindings(textMatches, ad.seller.isCommercial, place),
    ...linkFindings(links),
    ...(market ? priceFindings(ad.price, market.prices) : []),
  ]);

  return {
    ...scoreFindings(findings),
    findings,
    imageMatches,
    textMatches,
    providers: { reverseImage: image.status, textMatch: text.status, linkCheck: links.status, ...(market ? { priceCheck: market.status } : {}) },
  };
}
