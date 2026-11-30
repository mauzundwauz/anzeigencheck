"use client";

import { Link, usePathname } from "@/i18n/navigation";

export type NavItem = { href: string; label: string };

/** Header links; the current page gets the green pill from the design. */
export function NavLinks({ items, variant }: { items: NavItem[]; variant: "bar" | "menu" }) {
  const pathname = usePathname();
  return (
    <>
      {items.map(({ href, label }) => {
        const active = !href.includes("#") && pathname === href;
        const base = variant === "bar" ? "rounded-full px-3.5 py-1.5 text-sm font-semibold transition" : "block rounded-xl px-4 py-3 font-semibold";
        const state = active ? "bg-brand text-brand-ink" : "text-ink hover:bg-soft";
        return (
          <Link key={href} href={href} className={`${base} ${state}`} aria-current={active ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </>
  );
}
