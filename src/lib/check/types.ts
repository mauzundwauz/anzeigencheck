/**
 * Shared contract between the browser extension and the check API.
 * The extension extracts an `AdSnapshot` from the listing page, the API
 * answers with a `CheckResult`. Nothing of either is stored server-side.
 */

import type { Platform } from "./platforms";

export type { Platform };

export type AdSnapshot = {
  platform: Platform;
  /** Canonical listing URL, used to recognise the listing itself in search hits. */
  url: string;
  adId: string | null;
  title: string;
  /** Price in whole euros, null for "VB"/"Zu verschenken"/unparseable. */
  price: number | null;
  description: string;
  /** Main image first, at most a handful. */
  imageUrls: string[];
  seller: {
    name: string | null;
    /** ISO date (YYYY-MM-DD) from "Aktiv seit", if shown. */
    activeSince: string | null;
    isCommercial: boolean;
    /** Number of ratings where the platform shows one (eBay "(1.234)"); sent by extensions from 0.7.0. */
    ratingCount?: number | null;
  };
  shippingOnly: boolean;
  /** Place as the platform shows it ("50667 Köln - Innenstadt"); sent by extensions from 0.6.1. */
  location?: string | null;
};

export type RiskLevel = "low" | "medium" | "high";

/**
 * A single finding. `code` is a stable key that clients translate
 * (extension: chrome.i18n, web: next-intl); `params` fill placeholders.
 */
export type Finding = {
  code: FindingCode;
  weight: number;
  params?: Record<string, string | number>;
};

export type FindingCode =
  | "image_found_elsewhere"
  | "image_found_on_shop"
  | "image_in_other_listing"
  | "text_found_elsewhere"
  | "off_platform_contact"
  | "off_platform_payment"
  | "friends_payment"
  | "advance_payment"
  | "urgency"
  | "phishing_link"
  | "new_seller_expensive"
  | "shipping_only_expensive"
  | "foreign_seller_story"
  | "courier_story"
  | "fake_payment_confirmation"
  | "sensitive_data_request"
  | "identity_request"
  | "overpayment"
  | "dangerous_link"
  | "fake_shop_link"
  | "risky_shop_link"
  | "image_in_other_listing_unclear"
  | "image_on_overview_pages"
  | "also_listed_nearby"
  | "pickup_cash_only"
  | "payment_outside_platform"
  | "account_takeover_signs"
  | "item_abroad"
  | "few_ratings_expensive"
  | "price_far_below_market"
  | "buyer_protection";

export type SearchHit = {
  title: string;
  url: string;
  source: string;
  /** Text excerpt from the search engine; only used server-side to verify a text match. */
  snippet?: string;
  /** Lens thumbnail of the hit; only used server-side to compare it with the listing photo. */
  thumbnail?: string;
};

export type ProviderStatus = "ok" | "skipped" | "error";

export type CheckResult = {
  level: RiskLevel;
  /** 0..100, higher = riskier. */
  score: number;
  findings: Finding[];
  imageMatches: SearchHit[];
  textMatches: SearchHit[];
  providers: {
    reverseImage: ProviderStatus;
    textMatch: ProviderStatus;
    /** Google Web Risk for links in the description; absent on older API versions. */
    linkCheck?: ProviderStatus;
    /** Market price comparison (eBay, private sellers, expensive items); absent when not run. */
    priceCheck?: ProviderStatus;
  };
  usage: {
    remaining: number;
    limit: number;
    /** "pro" when the device is linked to an account with an active subscription (0002); absent means free. */
    plan?: "free" | "pro";
    /** what remaining/limit count: today's free checks of this device or the Pro account's month (0004) */
    period?: "day" | "month";
  };
};
