import { getTranslations } from "next-intl/server";
import { Puzzle } from "lucide-react";
import { chromeStoreUrl } from "@/lib/store";

export async function InstallButton({ size = "md" }: { size?: "md" | "lg" }) {
  const t = await getTranslations("nav");
  const url = chromeStoreUrl();
  const cls = `btn btn-primary ${size === "lg" ? "px-5 py-3.5 text-base" : "text-sm"}`;
  if (!url) {
    return (
      <span className={cls} aria-disabled="true">
        <Puzzle className="size-4" aria-hidden /> {t("soon")}
      </span>
    );
  }
  return (
    <a href={url} className={cls} target="_blank" rel="noopener noreferrer">
      <Puzzle className="size-4" aria-hidden /> {t("install")}
    </a>
  );
}
