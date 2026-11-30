"use client";

import { useActionState, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Printer } from "lucide-react";
import { TurnstileField } from "@/components/turnstile-field";
import { submitContractRequest, type ContractState } from "@/lib/legal/actions";
import { parseContractRequest, requestLines, type RequestMode } from "@/lib/legal/contract-request";

const LABEL_KEYS = [
  "name", "email", "accountEmail", "contract", "contract_pro", "contract_single", "cancelType",
  "cancel_regular", "cancel_extraordinary", "cancelDate", "cancelDateNext", "orderDate", "reason",
] as const;

/**
 * Shared form for "Verträge hier kündigen" and "Vertrag widerrufen": step 1
 * collects the details, step 2 shows them and has the button that actually
 * sends ("Jetzt kündigen" / "Widerruf bestätigen"). The inputs stay in the
 * form while hidden, so step 2 submits exactly what step 1 showed.
 */
export function ContractForm({ mode, locale, siteKey }: { mode: RequestMode; locale: "de" | "en"; siteKey: string }) {
  const t = useTranslations("legal");
  const f = useTranslations("legal.form");
  const [state, action, pending] = useActionState<ContractState, FormData>(submitContractRequest, {});
  const [preview, setPreview] = useState<string[] | null>(null);
  const [extraordinary, setExtraordinary] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const cancel = mode === "cancel";

  if (state.done) {
    const d = state.done;
    return (
      <div className="rounded-2xl border border-line bg-surface p-6" role="status">
        <CheckCircle2 className="size-8 text-brand" aria-hidden />
        <h2 className="mt-3 text-xl font-bold">{cancel ? t("cancel.doneTitle") : t("withdraw.doneTitle")}</h2>
        <p className="mt-3 font-semibold">{f("receivedAt")}: {d.receivedAt}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {d.lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
        <p className="mt-4 text-sm">{d.effect}</p>
        <p className={`mt-4 text-sm ${d.mailed ? "text-muted" : "font-semibold text-stop"}`}>
          {d.mailed ? f("mailSent", { email: d.email }) : f("mailFailed")}
        </p>
        <button type="button" onClick={() => window.print()} className="btn btn-ghost mt-5 text-sm print:hidden">
          <Printer className="size-4" aria-hidden /> {f("print")}
        </button>
      </div>
    );
  }

  const labels = Object.fromEntries(LABEL_KEYS.map((k) => [k, f(k)]));
  const next = () => {
    const el = form.current;
    if (!el || !el.reportValidity()) return;
    const parsed = parseContractRequest(new FormData(el));
    setPreview(parsed ? requestLines(parsed, labels) : []);
  };

  const error =
    state.error === "captcha" ? f("errorCaptcha") : state.error === "send" ? f("errorSend") : state.error || preview?.length === 0 ? f("errorInvalid") : null;
  const label = "mb-1.5 block text-sm font-semibold";

  return (
    <form ref={form} action={action} className="relative space-y-5" onSubmit={(e) => {
        // Enter in step 1 must lead to the confirmation step, never send directly
        if (!preview?.length) {
          e.preventDefault();
          next();
        }
      }}>
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="locale" value={locale} />

      <div className={preview?.length ? "hidden" : "space-y-5"}>
        <label className="block">
          <span className={label}>{f("name")}</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" className="field" />
        </label>
        <label className="block">
          <span className={label}>{f("email")}</span>
          <input name="email" type="email" required maxLength={254} autoComplete="email" className="field" />
        </label>
        <label className="block">
          <span className={label}>{f("accountEmail")}</span>
          <input name="accountEmail" type="email" maxLength={254} className="field" />
        </label>

        {cancel ? (
          <>
            <input type="hidden" name="contract" value="pro" />
            <p className="text-sm"><span className="font-semibold">{f("contract")}:</span> {f("contract_pro")}</p>
            <fieldset>
              <legend className={label}>{f("cancelType")}</legend>
              <div className="space-y-2">
                {(["regular", "extraordinary"] as const).map((v) => (
                  <label key={v} className="flex items-center gap-2 text-sm">
                    <input type="radio" name="cancelType" value={v} defaultChecked={v === "regular"} onChange={() => setExtraordinary(v === "extraordinary")} />
                    {f(`cancel_${v}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className={label}>{f("cancelDate")}</span>
              <input name="cancelDate" type="date" className="field" />
              <span className="mt-1 block text-xs text-muted">{f("cancelDateHint")}</span>
            </label>
          </>
        ) : (
          <>
            <fieldset>
              <legend className={label}>{f("contract")}</legend>
              <div className="space-y-2">
                {(["pro", "single"] as const).map((v) => (
                  <label key={v} className="flex items-center gap-2 text-sm">
                    <input type="radio" name="contract" value={v} defaultChecked={v === "pro"} />
                    {f(`contract_${v}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className={label}>{f("orderDate")}</span>
              <input name="orderDate" type="date" className="field" />
            </label>
          </>
        )}

        <label className="block">
          <span className={label}>{extraordinary ? f("reason") : f("reasonOptional")}</span>
          <textarea name="reason" rows={3} maxLength={1000} required={extraordinary} minLength={extraordinary ? 3 : undefined} className="field" />
        </label>
      </div>

      {preview?.length ? (
        <div className="rounded-2xl border-2 border-brand bg-surface p-5">
          <h2 className="text-lg font-bold">{cancel ? t("cancel.confirmTitle") : t("withdraw.confirmTitle")}</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {preview.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
      ) : null}

      <TurnstileField siteKey={siteKey} resetKey={state} />
      {error && <p className="text-sm font-medium text-stop" role="alert">{error}</p>}

      {preview?.length ? (
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? f("sending") : cancel ? t("cancel.submit") : t("withdraw.submit")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setPreview(null)} disabled={pending}>{f("back")}</button>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" onClick={next}>
          {cancel ? t("cancel.next") : t("withdraw.next")}
        </button>
      )}
    </form>
  );
}
