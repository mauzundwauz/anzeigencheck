"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Laptop } from "lucide-react";

type Device = { id: string; linkedAt: string; checksToday: number };

export function DeviceList({ devices }: { devices: Device[] }) {
  const t = useTranslations("account");
  const format = useFormatter();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (devices.length === 0) return <p className="text-sm text-muted">{t("noDevices")}</p>;

  async function remove(id: string) {
    setBusy(id);
    await fetch("/api/account/devices", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => null);
    startTransition(() => router.refresh());
    setBusy(null);
  }

  return (
    <ul className="divide-y divide-line">
      {devices.map((d, i) => (
        <li key={d.id} className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-soft text-muted"><Laptop className="size-4" aria-hidden /></span>
            <div>
              <p className="font-semibold">{t("device", { n: i + 1 })}</p>
              <p className="text-xs text-muted">
                {t("linkedAt", { date: format.dateTime(new Date(d.linkedAt), { dateStyle: "medium" }) })} · {t("deviceChecks", { count: d.checksToday })}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => remove(d.id)} disabled={busy === d.id} className="text-sm font-semibold text-stop hover:underline disabled:opacity-50">
            {t("remove")}
          </button>
        </li>
      ))}
    </ul>
  );
}
