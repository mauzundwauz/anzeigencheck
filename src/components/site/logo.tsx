/** Brand mark: a magnifier over a listing, with a green check in the lens. */
export function LogoMark({ className = "size-9", onDark = false }: { className?: string; onDark?: boolean }) {
  const frame = onDark ? "#ecf7f0" : "#0f1f17";
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <line x1="11.5" y1="28.5" x2="4" y2="36" stroke={frame} strokeWidth="5" strokeLinecap="round" />
      <circle cx="22" cy="18" r="14" fill="#fff" stroke={frame} strokeWidth="3.5" />
      <rect x="14" y="11" width="9" height="7" rx="1.5" fill="#cfe9d9" />
      <rect x="14" y="20.5" width="12" height="2" rx="1" fill="#cfe9d9" />
      <rect x="14" y="24.5" width="8" height="2" rx="1" fill="#cfe9d9" />
      <circle cx="28.5" cy="23.5" r="6.5" fill="#179b4c" />
      <path d="m25.6 23.6 2 2 3.6-3.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ onDark = false, size = "md" }: { onDark?: boolean; size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <LogoMark onDark={onDark} className={size === "lg" ? "size-11" : "size-9"} />
      <span className={size === "lg" ? "text-2xl" : "text-xl"}>
        <span className={onDark ? "text-white" : "text-ink"}>Anzeigen</span>
        <span className={onDark ? "text-accent" : "text-brand"}>lupe</span>
      </span>
    </span>
  );
}
