"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { MailCheck } from "lucide-react";
import { TurnstileField } from "@/components/turnstile-field";
import { sendLoginLink, type LoginState } from "./actions";

export function LoginForm({ next, siteKey }: { next: string; siteKey: string }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {});

  if (state.sent) {
    return (
      <div className="rounded-2xl border border-line bg-soft p-6" role="status">
        <MailCheck className="size-7 text-brand" aria-hidden />
        <p className="mt-3 text-lg font-bold">{t("sentTitle")}</p>
        <p className="mt-1 text-muted">{t("sentBody")}</p>
      </div>
    );
  }

  const error = state.error === "captcha" ? t("captcha") : state.error === "config" ? t("notConfigured") : state.error ? t("error") : null;
  return (
    <form action={action} className="relative space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">{t("email")}</span>
        <input name="email" type="email" required autoComplete="email" className="field" placeholder="name@beispiel.de" />
      </label>
      <TurnstileField siteKey={siteKey} resetKey={state} />
      {error && <p className="text-sm font-medium text-stop" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? t("sending") : t("submit")}
      </button>
    </form>
  );
}
