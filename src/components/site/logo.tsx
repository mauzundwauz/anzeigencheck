/**
 * Brand mark from the design: a magnifier over a listing card (picture,
 * text lines, price) with a green shield and check in the lens.
 */
export function LogoMark({ className = "size-11", onDark = false }: { className?: string; onDark?: boolean }) {
  // The ring follows the text colour, so it turns light in dark mode.
  const ring = onDark ? "#ffffff" : "currentColor";
  return (
    <svg viewBox="0 0 48 48" className={`${onDark ? "" : "text-ink"} ${className}`} aria-hidden>
      <path d="M14.5 33.5 5 43" stroke={ring} strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="26" cy="21" r="17" fill="#fff" stroke={ring} strokeWidth="3.6" />
      <rect x="15.5" y="11" width="18" height="12" rx="1.8" fill="#5cc29a" />
      <path d="M15.5 23 22 15.8l4 4.2 3-2.8 4.5 4.6V23Z" fill="#2e8f6a" />
      <path d="m18 12.8 3 2.2-3 2" fill="none" stroke="#e8fff3" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="15.5" y="25.2" width="11" height="1.8" rx=".9" fill="#7fcfb0" />
      <rect x="15.5" y="28.4" width="8" height="1.8" rx=".9" fill="#7fcfb0" />
      <rect x="15.5" y="31.4" width="5" height="2" rx=".9" fill="#2e5e4b" />
      <path d="M33.5 21.5 41 24v5.6c0 4.4-3.2 7.6-7.5 9.2-4.3-1.6-7.5-4.8-7.5-9.2V24Z" fill="#11a640" stroke="#fff" strokeWidth="1.6" />
      <path d="m30.3 29.6 2.3 2.3 4.2-4.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ onDark = false, size = "md" }: { onDark?: boolean; size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-display font-extrabold tracking-[-0.02em]">
      <LogoMark onDark={onDark} className={size === "lg" ? "size-12" : "size-[46px]"} />
      <span className={size === "lg" ? "text-[30px]" : "text-[29px]"}>
        <span className={onDark ? "text-white" : "text-ink"}>Anzeigen</span>
        <span className={onDark ? "text-accent" : "text-brand"}>lupe</span>
      </span>
    </span>
  );
}
