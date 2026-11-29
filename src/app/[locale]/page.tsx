import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const steps = ["one", "two", "three"] as const;

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-semibold">{t("headline")}</h1>
      <p className="mt-4 text-lg opacity-80">{t("intro")}</p>

      <ol className="mt-10 space-y-4">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span className="font-semibold" style={{ color: "var(--accent)" }}>{i + 1}.</span>
            <span>{t(`steps.${s}`)}</span>
          </li>
        ))}
      </ol>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t("privacyTitle")}</h2>
        <p className="mt-2 opacity-80">{t("privacy")}</p>
      </section>

      <p className="mt-12 text-sm opacity-60">{t("disclaimer")}</p>
    </main>
  );
}
