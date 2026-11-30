import Image from "next/image";

/**
 * Logos of the marketplaces the extension works on, used only to name them
 * ("works on …"). Shown unchanged on white tiles in both themes so each logo
 * keeps its own colours and stays readable in dark mode.
 */
const PLATFORMS = [
  { name: "Kleinanzeigen", src: "/platforms/kleinanzeigen.webp", w: 370, h: 96, size: 1.35 },
  { name: "willhaben", src: "/platforms/willhaben.webp", w: 189, h: 96, size: 1.45 },
  { name: "markt.de", src: "/platforms/markt-de.svg", w: 2625, h: 522, size: 0.78 },
  { name: "Vinted", src: "/platforms/vinted.webp", w: 297, h: 96, size: 0.85 },
  { name: "eBay", src: "/platforms/ebay.svg", w: 150, h: 80, size: 1.05 },
] as const;

export const PLATFORM_NAMES = PLATFORMS.map((p) => p.name);

export function PlatformLogos({ size = "md", className = "" }: { size?: "sm" | "md"; className?: string }) {
  const base = size === "sm" ? 20 : 28;
  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {PLATFORMS.map((p) => {
        const height = Math.round(base * p.size);
        return (
          <li
            key={p.name}
            className={`flex items-center justify-center rounded-xl border border-line bg-white shadow-sm ${size === "sm" ? "h-9 px-2.5" : "h-[3.25rem] px-3.5"}`}
          >
            <Image unoptimized src={p.src} alt={p.name} width={Math.round((p.w / p.h) * height)} height={height} style={{ height }} className="w-auto" />
          </li>
        );
      })}
    </ul>
  );
}
