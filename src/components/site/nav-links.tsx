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
        const base = variant === "bar" ? "whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition" : "block rounded-xl px-4 py-3 font-semibold";
        const state = active ? "bg-gradient-to-b from-[#13a947] to-[#038129] text-white shadow-[0_4px_12px_-4px_rgba(3,129,41,.5)]" : "text-ink hover:text-brand";
        return (
          <Link key={href} href={href} className={`${base} ${state}`} aria-current={active ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </>
  );
}
