import { evaluateHeuristics } from "./heuristics";
import {
  imageFindings,
  pickSearchPhrase,
  relevantImageHits,
  textFindings,
  verifiedTextHits,
  withoutOwnListing,
} from "./matches";
import { exactTextSearch, reverseImageSearch } from "./providers";
import { scoreFindings, sortFindings } from "./scoring";
import type { AdSnapshot, CheckResult, SearchHit } from "./types";

export type CheckDeps = {
  serpApiKey: string | undefined;
  fetchImpl?: typeof fetch;
  today?: Date;
};

/**
 * Runs all checks for one listing. Search providers run in parallel and may
 * fail independently; the result then says which ones were missing.
 * The snapshot only lives for this call — nothing is persisted.
 */
/** Snippets are third-party text and only needed for verification; they are not sent back. */
const publicHit = ({ title, url, source }: SearchHit): SearchHit => ({ title, url, source });

export async function runCheck(ad: AdSnapshot, deps: CheckDeps): Promise<Omit<CheckResult, "usage">> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const phrase = pickSearchPhrase(ad.description);

  const [image, text] = await Promise.all([
    reverseImageSearch(ad.imageUrls[0], deps.serpApiKey, fetchImpl),
    exactTextSearch(phrase, deps.serpApiKey, fetchImpl),
  ]);

  const imageMatches = withoutOwnListing(relevantImageHits(image.hits), ad.url, ad.adId).map(publicHit);
  const textMatches = withoutOwnListing(verifiedTextHits(text.hits, phrase), ad.url, ad.adId).map(publicHit);

  const findings = sortFindings([
    ...evaluateHeuristics(ad, deps.today),
    ...imageFindings(imageMatches, ad.seller.isCommercial),
    ...textFindings(textMatches, ad.seller.isCommercial),
  ]);

  return {
    ...scoreFindings(findings),
    findings,
    imageMatches,
    textMatches,
    providers: { reverseImage: image.status, textMatch: text.status },
  };
}
