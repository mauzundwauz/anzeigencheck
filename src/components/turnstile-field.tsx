"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import Script from "next/script";

/**
 * Taken from the KUPPLR base. The human check for public forms that talk to Supabase Auth
 * (registration, "forgot password"). 05.11.2026: bots found both forms,
 * Supabase sent confirmation mails to strangers, the strangers clicked
 * "spam", Supabase shut the project's mail service.
 *
 * Three parts, all of which the server checks (lib/turnstile/verify.ts,
 * `verifyHuman`):
 *   - the Turnstile widget, when a site key is configured;
 *   - the hidden `t` field with the time the form appeared, the fallback
 *     without keys (a person needs a few seconds, a bot does not);
 *   - the honeypot `website`: a field no person sees, so a value in it is
 *     a bot. The server answers a filled honeypot like a success.
 *
 * `resetKey` changes after a failed attempt; a Turnstile token may be
 * validated once, so the widget has to issue a new one or the second
 * try fails too and the person concludes the form is broken.
 */
declare global {
  interface Window {
    turnstile?: { reset: (container?: string | HTMLElement) => void };
  }
}

export function TurnstileField({
  siteKey,
  resetKey,
}: {
  siteKey: string;
  /** Any value that changes when the last submission failed. */
  resetKey?: unknown;
}) {
  const locale = useLocale();
  const widget = useRef<HTMLDivElement>(null);
  const [shownAt, setShownAt] = useState("");

  useEffect(() => {
    setShownAt(String(Date.now()));
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.turnstile && widget.current) window.turnstile.reset(widget.current);
  }, [resetKey]);

  return (
    <>
      {siteKey && (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      )}
      <input type="hidden" name="t" value={shownAt} />
      <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {siteKey && (
        <div
          ref={widget}
          className="cf-turnstile"
          data-sitekey={siteKey}
          data-language={locale}
          data-theme="auto"
        />
      )}
    </>
  );
}
