import { renderMailHtml, type MailContent } from "./template";

/**
 * HTML templates for the mails Supabase Auth sends (Dashboard →
 * Authentication → Emails). Supabase has one template per mail and no
 * language switch, so they are German with a short English line.
 * `npm run mail:templates` writes them to supabase/templates/, a test keeps
 * the files in sync with this source.
 */

export type AuthTemplate = { id: string; name: string; subject: string; content: MailContent };

const SITE = "https://anzeigenlupe.de";
const common = { lang: "de" as const, siteUrl: SITE };

export const AUTH_TEMPLATES: AuthTemplate[] = [
  {
    id: "magic_link",
    name: "Magic Link",
    subject: "Dein Anmeldelink für Anzeigenlupe",
    content: {
      ...common,
      preheader: "Ein Klick und du bist angemeldet. Der Link gilt eine Stunde.",
      heading: "Melde dich bei Anzeigenlupe an",
      paragraphs: ["Hallo,", "klicke auf den Knopf, um dich bei Anzeigenlupe anzumelden. Der Link gilt eine Stunde und funktioniert nur einmal."],
      button: { label: "Jetzt anmelden", url: "{{ .ConfirmationURL }}" },
      after: ["Viele Grüße\nAnzeigenlupe"],
      note: "Du hast keinen Link angefordert? Dann ignoriere diese E-Mail einfach, ohne Klick passiert nichts.\nEnglish: Click the button to sign in to Anzeigenlupe. The link works once and expires after one hour.",
    },
  },
  {
    id: "confirmation",
    name: "Confirm signup",
    subject: "Willkommen bei Anzeigenlupe: bitte E-Mail bestätigen",
    content: {
      ...common,
      preheader: "Bestätige deine E-Mail-Adresse, dann ist dein Konto fertig.",
      heading: "Willkommen bei Anzeigenlupe",
      paragraphs: [
        "Hallo,",
        "schön, dass du da bist. Bestätige deine E-Mail-Adresse mit einem Klick, dann ist dein Konto fertig und du bist angemeldet.",
      ],
      button: { label: "E-Mail bestätigen", url: "{{ .ConfirmationURL }}" },
      after: [
        "Mit dem Konto kannst du Pro buchen oder KI-Einzelanalysen kaufen und die Chrome-Erweiterung verbinden. Kostenlos prüfen geht weiterhin ohne Konto.",
        "Viele Grüße\nAnzeigenlupe",
      ],
      note: "Du hast dich nicht angemeldet? Dann ignoriere diese E-Mail, es wird kein Konto angelegt.\nEnglish: Confirm your e-mail address to finish your Anzeigenlupe account.",
    },
  },
  {
    id: "email_change",
    name: "Change Email Address",
    subject: "Neue E-Mail-Adresse für Anzeigenlupe bestätigen",
    content: {
      ...common,
      preheader: "Bitte bestätige deine neue E-Mail-Adresse.",
      heading: "Neue E-Mail-Adresse bestätigen",
      paragraphs: ["Hallo,", "du möchtest die E-Mail-Adresse deines Anzeigenlupe-Kontos ändern:"],
      rows: [
        ["Bisher", "{{ .Email }}"],
        ["Neu", "{{ .NewEmail }}"],
      ],
      button: { label: "Änderung bestätigen", url: "{{ .ConfirmationURL }}" },
      after: ["Viele Grüße\nAnzeigenlupe"],
      note: "Das warst du nicht? Dann ignoriere diese E-Mail und schreib uns an hallo@anzeigenlupe.de.\nEnglish: Confirm the new e-mail address of your Anzeigenlupe account.",
    },
  },
  {
    id: "reauthentication",
    name: "Reauthentication",
    subject: "Dein Bestätigungscode für Anzeigenlupe",
    content: {
      ...common,
      preheader: "Dein Code: {{ .Token }}",
      heading: "Dein Bestätigungscode",
      paragraphs: ["Hallo,", "gib diesen Code ein, um die Aktion zu bestätigen:"],
      rows: [["Code", "{{ .Token }}"]],
      after: ["Viele Grüße\nAnzeigenlupe"],
      note: "Das warst du nicht? Dann ignoriere diese E-Mail.\nEnglish: Enter this code to confirm the action.",
    },
  },
];

export function renderAuthTemplate(t: AuthTemplate): string {
  return renderMailHtml(t.content);
}
