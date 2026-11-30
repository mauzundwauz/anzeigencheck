import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";

const handleI18nRouting = createMiddleware(routing);

/**
 * next-intl routing first, then the Supabase session refresh writes its
 * cookies onto exactly that response (order from the KUPPLR base).
 */
export default async function middleware(request: NextRequest) {
  const response = handleI18nRouting(request);
  return updateSession(request, response);
}

export const config = {
  // everything except API routes, the auth callback, Next internals and files with an extension
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
