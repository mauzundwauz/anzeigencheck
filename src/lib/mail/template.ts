/**
 * One HTML layout for every e-mail of Anzeigenlupe (website mails and the
 * Supabase auth templates): white card on a light green background, logo,
 * green button, imprint line. Table layout with inline styles, because mail
 * clients ignore most CSS; 600 px wide and fluid below that for phones.
 * Text is escaped, so Supabase placeholders like {{ .ConfirmationURL }}
 * pass through unchanged.
 */

export type MailSection = { h: string; p: string[] };

export type MailContent = {
  lang: "de" | "en";
  /** hidden preview line shown by mail apps next to the subject */
  preheader: string;
  heading: string;
  paragraphs: string[];
  rows?: [string, string][];
  button?: { label: string; url: string };
  after?: string[];
  /** small grey text under the card content, e.g. "if this was not you" */
  note?: string;
  /** long legal texts (AGB, Widerrufsbelehrung) in small print below */
  appendix?: { title: string; sections: MailSection[] }[];
  siteUrl: string;
};

const C = {
  bg: "#eef7f1",
  card: "#ffffff",
  ink: "#0d1b14",
  muted: "#4b5a52",
  line: "#e3ebe6",
  brand: "#0c9a3e",
  tint: "#e8f8ee",
  font: "'Nunito Sans', 'Segoe UI', Helvetica, Arial, sans-serif",
};

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Escaped text with line breaks kept. */
const t = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");

const FOOTER = {
  de: { imprint: "Impressum", privacy: "Datenschutz", terms: "AGB", why: "Du bekommst diese E-Mail, weil du Anzeigenlupe nutzt." },
  en: { imprint: "Imprint", privacy: "Privacy", terms: "Terms", why: "You receive this e-mail because you use Anzeigenlupe." },
};

export function renderMailHtml(m: MailContent): string {
  const f = FOOTER[m.lang];
  const base = m.siteUrl.replace(/\/$/, "");
  const p = (s: string) =>
    `<p style="margin:0 0 14px;font:16px/1.6 ${C.font};color:${C.ink}">${t(s)}</p>`;
  const rows = m.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;border-collapse:separate;background:${C.tint};border-radius:12px">
${m.rows
  .map(
    ([k, v], i) =>
      `<tr><td style="padding:${i === 0 ? 14 : 6}px 16px ${i === m.rows!.length - 1 ? 14 : 6}px;font:14px/1.5 ${C.font};color:${C.muted};width:38%;vertical-align:top">${t(k)}</td><td style="padding:${i === 0 ? 14 : 6}px 16px ${i === m.rows!.length - 1 ? 14 : 6}px 0;font:600 14px/1.5 ${C.font};color:${C.ink};vertical-align:top">${t(v)}</td></tr>`,
  )
  .join("\n")}
</table>`
    : "";
  const button = m.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td style="border-radius:12px;background:${C.brand}">
<a href="${escapeHtml(m.button.url)}" style="display:inline-block;padding:14px 26px;font:700 16px/1.2 ${C.font};color:#ffffff;text-decoration:none;border-radius:12px">${t(m.button.label)}</a>
</td></tr></table>`
    : "";
  const note = m.note
    ? `<p style="margin:18px 0 0;padding-top:16px;border-top:1px solid ${C.line};font:13px/1.55 ${C.font};color:${C.muted}">${t(m.note)}</p>`
    : "";
  const appendix = (m.appendix ?? [])
    .map(
      (a) => `<tr><td style="padding:22px 32px 4px;font:700 13px/1.4 ${C.font};color:${C.ink};text-transform:uppercase;letter-spacing:.04em">${t(a.title)}</td></tr>
<tr><td style="padding:0 32px 8px">${a.sections
        .map(
          (s) =>
            `<p style="margin:12px 0 4px;font:700 12px/1.5 ${C.font};color:${C.ink}">${t(s.h)}</p>${s.p
              .map((x) => `<p style="margin:0 0 6px;font:12px/1.55 ${C.font};color:${C.muted}">${t(x)}</p>`)
              .join("")}`,
        )
        .join("")}</td></tr>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="${m.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${t(m.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${t(m.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 8px 18px"><a href="${base}" style="text-decoration:none"><img src="${base}/email/logo.png" width="214" height="40" alt="Anzeigenlupe" style="display:block;border:0;width:214px;height:40px"></a></td></tr>
<tr><td style="background:${C.card};border-radius:18px;border:1px solid ${C.line}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="height:6px;background:${C.brand};border-radius:18px 18px 0 0;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px 32px 18px">
<h1 style="margin:0 0 16px;font:800 24px/1.3 ${C.font};color:${C.ink}">${t(m.heading)}</h1>
${m.paragraphs.map(p).join("\n")}
${rows}
${button}
${(m.after ?? []).map(p).join("\n")}
${note}
</td></tr>
${appendix}
</table>
</td></tr>
<tr><td style="padding:20px 8px 0;font:12px/1.6 ${C.font};color:${C.muted}">
${t(f.why)}<br>
Anzeigenlupe · c/o P² Ventures UG (haftungsbeschränkt) · Krokusstr. 33 · 73663 Berglen<br>
<a href="${base}/${m.lang}/imprint" style="color:${C.brand}">${f.imprint}</a> · <a href="${base}/${m.lang}/privacy" style="color:${C.brand}">${f.privacy}</a> · <a href="${base}/${m.lang}/terms" style="color:${C.brand}">${f.terms}</a>
</td></tr>
</table>
</td></tr></table>
</body></html>
`;
}

/** Plain-text twin of the same content (multipart/alternative). */
export function renderMailText(m: MailContent): string {
  const out = [m.heading, "", ...m.paragraphs.flatMap((x) => [x, ""])];
  if (m.rows?.length) out.push(...m.rows.map(([k, v]) => `${k}: ${v}`), "");
  if (m.button) out.push(`${m.button.label}: ${m.button.url}`, "");
  out.push(...(m.after ?? []).flatMap((x) => [x, ""]));
  if (m.note) out.push(m.note, "");
  for (const a of m.appendix ?? []) {
    out.push("----------------------------------------", "", a.title.toUpperCase(), "");
    for (const s of a.sections) out.push(s.h, ...s.p, "");
  }
  out.push("--", "Anzeigenlupe · c/o P² Ventures UG (haftungsbeschränkt) · Krokusstr. 33 · 73663 Berglen", m.siteUrl);
  return out.join("\n");
}
