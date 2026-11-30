"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CircleCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";

const KEY = "anzeigencheck.pendingDevice";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Phase = "missing" | "login" | "linking" | "done" | "limit" | "error";

/**
 * The extension opens /connect#device=<id>. The id stays in the fragment so
 * it never reaches server logs; until the person has signed in it waits in
 * localStorage (the e-mail link may open in a new tab of the same browser).
 */
export function ConnectFlow({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("connect");
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>("linking");

  useEffect(() => {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get("device");
    let device: string | null = null;
    try {
      if (fromHash && UUID.test(fromHash)) localStorage.setItem(KEY, fromHash);
      device = localStorage.getItem(KEY);
    } catch {
      device = fromHash && UUID.test(fromHash) ? fromHash : null;
    }
    if (fromHash) history.replaceState(null, "", window.location.pathname);
    if (!device || !UUID.test(device)) return setPhase("missing");
    if (!signedIn) return setPhase("login");

    fetch("/api/account/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: device }),
    })
      .then(async (res) => {
        if (res.ok) {
          try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
          return setPhase("done");
        }
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setPhase(body.error === "device_limit" ? "limit" : "error");
      })
      .catch(() => setPhase("error"));
  }, [signedIn]);

  if (phase === "done") {
    return (
      <div className="rounded-2xl border border-line bg-soft p-6" role="status">
        <CircleCheck className="size-8 text-go" aria-hidden />
        <p className="mt-3 text-lg font-bold">{t("done")}</p>
        <p className="mt-1 text-muted">{t("doneBody")}</p>
        <Link href="/account" className="btn btn-primary mt-5">{t("toAccount")}</Link>
      </div>
    );
  }
  if (phase === "login") {
    return (
      <div>
        <p className="text-muted">{t("loginFirst")}</p>
        <Link href={`/login?next=/${locale}/connect`} className="btn btn-primary mt-5">{t("login")}</Link>
      </div>
    );
  }
  const text = phase === "missing" ? t("missing") : phase === "limit" ? t("limit") : phase === "error" ? t("error") : t("linking");
  return (
    <div>
      <p className={phase === "linking" ? "text-muted" : "font-medium"} role="status">{text}</p>
      {(phase === "limit" || phase === "error") && <Link href="/account" className="btn btn-ghost mt-5">{t("toAccount")}</Link>}
    </div>
  );
}
