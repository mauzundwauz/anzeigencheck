import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { LogoMark } from "@/components/site/logo";
import { getCurrentUser } from "@/lib/auth/session";
import { ConnectFlow } from "./connect-flow";

/** Sign-in pages stay out of the index. */
export const metadata = { robots: { index: false, follow: true } };

export const dynamic = "force-dynamic";

export default async function ConnectPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("connect");
  const user = await getCurrentUser();
  return (
    <>
      <SiteHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16">
        <LogoMark className="size-12" />
        <h1 className="mt-4 mb-6 text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <ConnectFlow signedIn={user !== null} />
      </main>
      <SiteFooter />
    </>
  );
}
