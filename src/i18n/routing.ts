import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["de", "en"],
  defaultLocale: "de",
  localePrefix: "always",
  // Canonical and hreflang come from page metadata (src/lib/seo). The middleware's own
  // Link header would add x-default = "/", which only redirects.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
