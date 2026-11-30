import { z } from "zod";

/**
 * Cancellation (§ 312k BGB, "Verträge hier kündigen") and withdrawal
 * (§ 356a BGB, "Vertrag widerrufen", in force since 19.06.2026) as forms
 * without login. Nothing is stored: the request goes as e-mail to us and,
 * with the time of receipt, as confirmation to the customer.
 */

export const CONTRACTS = ["pro", "single"] as const;
export type ContractKind = (typeof CONTRACTS)[number];
export type RequestMode = "cancel" | "withdraw";

const text = (max: number) => z.string().trim().max(max);
const day = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);

export const contractRequestSchema = z.object({
  mode: z.enum(["cancel", "withdraw"]),
  name: text(120).min(2),
  email: z.string().trim().toLowerCase().email().max(254),
  accountEmail: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(254)]),
  contract: z.enum(CONTRACTS),
  orderDate: day,
  /** cancel only: "regular" (next possible date) or "extraordinary" (with reason) */
  cancelType: z.enum(["regular", "extraordinary"]),
  cancelDate: day,
  reason: text(1000),
  locale: z.enum(["de", "en"]),
});
export type ContractRequest = z.infer<typeof contractRequestSchema>;

export function parseContractRequest(form: FormData): ContractRequest | null {
  const get = (k: string) => String(form.get(k) ?? "");
  const parsed = contractRequestSchema.safeParse({
    mode: get("mode"),
    name: get("name"),
    email: get("email"),
    accountEmail: get("accountEmail"),
    contract: get("contract"),
    orderDate: get("orderDate"),
    cancelType: get("cancelType") || "regular",
    cancelDate: get("cancelDate"),
    reason: get("reason"),
    locale: get("locale") === "en" ? "en" : "de",
  });
  if (!parsed.success) return null;
  const r = parsed.data;
  // extraordinary cancellation needs a reason; only the subscription can be cancelled
  if (r.mode === "cancel" && r.cancelType === "extraordinary" && r.reason.length < 3) return null;
  if (r.mode === "cancel" && r.contract !== "pro") return null;
  return r;
}

/** Label/value pairs that describe the request (e-mails, confirmation page). */
export function requestRows(r: ContractRequest, labels: Record<string, string>): [string, string][] {
  const rows: [string, string][] = [
    [labels.name, r.name],
    [labels.email, r.email],
    ...(r.accountEmail ? [[labels.accountEmail, r.accountEmail] as [string, string]] : []),
    [labels.contract, labels[`contract_${r.contract}`]],
  ];
  if (r.mode === "cancel") {
    rows.push([labels.cancelType, labels[`cancel_${r.cancelType}`]]);
    rows.push([labels.cancelDate, r.cancelDate ? formatDay(r.cancelDate, r.locale) : labels.cancelDateNext]);
  } else if (r.orderDate) {
    rows.push([labels.orderDate, formatDay(r.orderDate, r.locale)]);
  }
  if (r.reason) rows.push([labels.reason, r.reason]);
  return rows;
}

export function requestLines(r: ContractRequest, labels: Record<string, string>): string[] {
  return requestRows(r, labels).map(([k, v]) => `${k}: ${v}`);
}

/** "2026-12-31" → "31. Dezember 2026" (date inputs send ISO days). */
export function formatDay(iso: string, locale: "de" | "en"): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Berlin" }).format(d);
}

/** Time of receipt in Germany, as the confirmation has to state it. */
export function formatReceived(at: Date, locale: "de" | "en"): string {
  const s = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Berlin" }).format(at);
  return locale === "de" ? `${s} Uhr` : `${s} (German time)`;
}
