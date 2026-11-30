import { getTranslations } from "next-intl/server";
import type { LucideIcon } from "lucide-react";
import { Bike, ChevronDown, CreditCard, Headphones, ImageIcon, ShieldAlert, Smartphone, Tag, UserRound } from "lucide-react";
import { RiskGauge, Shield, Sparks } from "./illustrations";

/*
 * Illustrations of the result the extension shows, drawn in HTML. They are
 * labelled as examples; the texts are real finding types of the check.
 */

function Thumb({ icon: Icon, price, className = "" }: { icon: LucideIcon; price: string; className?: string }) {
  return (
    <div className={`relative grid place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-[#f1f4f2] to-[#cfd8d3] text-[#7d8a83] ${className}`}>
      <Icon className="size-1/2" strokeWidth={1.25} aria-hidden />
      <span className="absolute bottom-2 left-2 rounded-lg bg-[#0f1f17]/85 px-2 py-0.5 text-sm font-extrabold text-white">{price}</span>
    </div>
  );
}

export function VerdictBox({ title, sub, size = "md" }: { title: string; sub: string; size?: "sm" | "md" }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl bg-[#fde7e7] ${size === "sm" ? "p-2.5" : "p-3.5"}`}>
      <ShieldAlert className={`${size === "sm" ? "size-6" : "size-9"} shrink-0 text-stop`} aria-hidden />
      <div>
        <p className={`font-extrabold text-stop ${size === "sm" ? "text-sm" : "text-lg"}`}>{title}</p>
        <p className={`text-[#5b2a2a] ${size === "sm" ? "text-[10px]" : "text-xs"}`}>{sub}</p>
      </div>
    </div>
  );
}

/** Laptop with the listing and the extension's result, for dark heroes. */
export async function LaptopMock() {
  const t = await getTranslations("example");
  const rows = [
    { icon: ImageIcon, text: t("laptopR1") },
    { icon: UserRound, text: t("laptopR2") },
    { icon: CreditCard, text: t("laptopR3") },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[34rem] pt-6" aria-hidden>
      <div className="absolute -right-2 -top-4 z-10 sm:-right-6">
        <Shield className="size-24 drop-shadow-xl sm:size-32" />
        <Sparks className="absolute -right-6 -top-4 size-10" />
      </div>
      <div className="rounded-t-[1.4rem] border-[10px] border-b-[14px] border-[#1d2622] bg-[#1d2622] shadow-2xl [transform:perspective(1400px)_rotateY(-10deg)_rotateX(4deg)]">
        <div className="overflow-hidden rounded-md bg-white text-[#0f1f17]">
          <div className="flex items-center gap-2 border-b border-[#e2ebe5] px-3 py-2">
            <span className="text-xs font-extrabold">Anzeigen<span className="text-[#179b4c]">lupe</span></span>
          </div>
          <div className="grid grid-cols-[38%_1fr] gap-3 p-3">
            <Thumb icon={Headphones} price={t("laptopPrice")} className="aspect-[4/5]" />
            <div className="space-y-1.5">
              <VerdictBox title={t("high")} sub={t("highSub")} size="sm" />
              {rows.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 rounded-lg border border-[#e2ebe5] px-2 py-1.5 text-[10px] font-semibold sm:text-[11px]">
                  <Icon className="size-3.5 shrink-0 text-stop" />
                  <span className="flex-1">{text}</span>
                  <ChevronDown className="size-3 text-[#4f6158]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mx-[-6%] h-4 rounded-b-2xl bg-gradient-to-b from-[#c9d1cd] to-[#8c9691] shadow-xl" />
    </div>
  );
}

/** Phone with a listing and the shield, for the light "Anzeige prüfen" hero. */
export async function PhoneMock() {
  const t = await getTranslations("example");
  return (
    <div className="relative mx-auto h-64 w-56" aria-hidden>
      <div className="absolute left-0 top-0 h-72 w-44 -rotate-6 rounded-[2rem] border-[7px] border-[#1d2622] bg-white p-3 shadow-2xl">
        <Thumb icon={Bike} price={t("phonePrice")} className="h-28" />
        <div className="mt-3 space-y-2">
          <div className="h-2.5 w-4/5 rounded-full bg-[#d6dfda]" />
          <div className="h-2.5 w-3/5 rounded-full bg-[#d6dfda]" />
          <div className="h-2.5 w-2/3 rounded-full bg-[#d6dfda]" />
        </div>
      </div>
      <Shield className="absolute -right-4 top-6 size-32 drop-shadow-xl" />
      <Sparks className="absolute -right-8 -top-2 size-10" />
    </div>
  );
}

/** The "Beispielergebnis" card: listing, findings and the risk meter. */
export async function ExampleResult() {
  const t = await getTranslations("example");
  const rows = [
    { icon: Tag, label: t("rowPrice"), text: t("rowPriceT") },
    { icon: UserRound, label: t("rowSeller"), text: t("rowSellerT") },
    { icon: CreditCard, label: t("rowPayment"), text: t("rowPaymentT") },
    { icon: ImageIcon, label: t("rowPhoto"), text: t("rowPhotoT") },
  ];
  return (
    <div className="card grid gap-5 p-4 sm:p-5 md:grid-cols-[9rem_1fr_auto] md:items-center">
      <Thumb icon={Smartphone} price={t("price")} className="aspect-square w-full max-w-40 md:w-36" />
      <div>
        <VerdictBox title={t("high")} sub={t("highSub")} />
        <ul className="mt-2 divide-y divide-line">
          {rows.map(({ icon: Icon, label, text }) => (
            <li key={label} className="flex items-start gap-2.5 py-2 text-sm">
              <Icon className="mt-0.5 size-4 shrink-0 text-stop" aria-hidden />
              <span><strong>{label}:</strong> {text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-line md:border-l md:pl-5">
        <p className="mb-2 text-center text-sm font-bold">{t("meter")}</p>
        <RiskGauge score={80} label={t("highShort")} />
      </div>
    </div>
  );
}
