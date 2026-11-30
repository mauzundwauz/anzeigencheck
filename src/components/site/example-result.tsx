import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { CreditCard, ImageIcon, Info, Tag, UserRound } from "lucide-react";
import { RiskGauge } from "./illustrations";

/** Red warning box ("Hohes Betrugsrisiko") from the design. */
export function VerdictBox({ title, sub, small = false }: { title: string; sub: string; small?: boolean }) {
  return (
    <div className={`flex items-center rounded-xl bg-danger-bg ${small ? "gap-2 px-2.5 py-2" : "gap-3 px-3.5 py-2.5"}`}>
      <svg viewBox="0 0 32 36" className="h-9 w-8 shrink-0" aria-hidden>
        <path d="M16 1 31 6.5v11C31 27 24.5 32.5 16 35 7.5 32.5 1 27 1 17.5v-11Z" fill="#e02424" />
        <rect x="14.2" y="9" width="3.6" height="13" rx="1.8" fill="#fff" />
        <circle cx="16" cy="26.5" r="2.1" fill="#fff" />
      </svg>
      <div>
        <p className={`font-display font-bold leading-tight text-danger-ink ${small ? "text-[14.5px]" : "text-[17px]"}`}>{title}</p>
        <p className="text-[11.5px] text-danger-text">{sub}</p>
      </div>
    </div>
  );
}

/** The "Beispielergebnis" card: photo, warning rows and the risk meter. */
export async function ExampleResult({ compact = false }: { compact?: boolean }) {
  const t = await getTranslations("example");
  const rows = [
    { icon: Tag, label: t("rowPrice"), text: t("rowPriceT") },
    { icon: UserRound, label: t("rowSeller"), text: t("rowSellerT") },
    { icon: CreditCard, label: t("rowPayment"), text: t("rowPaymentT") },
    { icon: ImageIcon, label: t("rowPhoto"), text: t("rowPhotoT") },
  ];
  return (
    <div className={`card grid gap-4 p-3.5 ${compact ? "sm:grid-cols-[6.5rem_1fr]" : "sm:grid-cols-[8.5rem_1fr] lg:grid-cols-[8.5rem_1fr_9.5rem]"} items-center`}>
      <Image src="/design/example-iphone.webp" alt={t("photoAlt")} width={290} height={300} className="art w-full max-w-44 rounded-xl" />
      <div>
        <VerdictBox title={t("high")} sub={t("highSub")} small={compact} />
        <ul className="mt-2 divide-y divide-line">
          {rows.map(({ icon: Icon, label, text }) => (
            <li key={label} className="flex items-center gap-2 py-1 text-[13px]">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger-bg text-danger-ink">
                <Icon className="size-3.5" aria-hidden />
              </span>
              <span><strong className="font-bold">{label}:</strong> {text}</span>
            </li>
          ))}
        </ul>
      </div>
      {!compact && (
        <div className="border-line sm:col-span-2 lg:col-span-1 lg:border-l lg:pl-4">
          <p className="mb-2 flex items-center justify-between font-display text-[14px] font-bold">
            {t("meter")} <Info className="size-4 text-ink/75" aria-hidden />
          </p>
          <RiskGauge score={80} label={t("highShort")} />
        </div>
      )}
    </div>
  );
}
