// Writes the Supabase Auth mail templates (src/lib/mail/auth-templates.ts) to supabase/templates/.
import { build } from "esbuild";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const out = "node_modules/.cache/mail-templates.mjs";
await build({ entryPoints: ["src/lib/mail/auth-templates.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const { AUTH_TEMPLATES, renderAuthTemplate } = await import(pathToFileURL(out).href);
mkdirSync("supabase/templates", { recursive: true });
const index = ["# Supabase-Mailvorlagen", "", "Supabase → Authentication → Emails: je Vorlage Betreff und HTML (Datei-Inhalt) einfügen.", "", "| Vorlage | Betreff | Datei |", "|---|---|---|"];
for (const t of AUTH_TEMPLATES) {
  writeFileSync(`supabase/templates/${t.id}.html`, renderAuthTemplate(t));
  index.push(`| ${t.name} | ${t.subject} | \`${t.id}.html\` |`);
}
writeFileSync("supabase/templates/README.md", index.join("\n") + "\n");
rmSync(out);
console.log(`wrote ${AUTH_TEMPLATES.length} templates`);
