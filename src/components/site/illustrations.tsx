import type { ReactNode } from "react";
import { HIGH_FROM, MEDIUM_FROM } from "@/lib/check/scoring";

/** Big green shield with a check, the design's key visual. */
export function Shield({ className = "size-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden>
      <defs>
        <linearGradient id="shield-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fe08f" />
          <stop offset="1" stopColor="#12843f" />
        </linearGradient>
        <filter id="shield-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path d="M60 8 106 24v38c0 32-19 56-46 70C33 118 14 94 14 62V24Z" fill="#5fe08f" opacity=".45" filter="url(#shield-glow)" />
      <path d="M60 8 106 24v38c0 32-19 56-46 70C33 118 14 94 14 62V24Z" fill="url(#shield-fill)" stroke="#d9ffe8" strokeWidth="4" />
      <path d="M60 22 94 34v28c0 24-14 43-34 54-20-11-34-30-34-54V34Z" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="2" />
      <path d="m40 68 14 14 28-30" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Three short strokes, used as a "spark" next to visuals. */
export function Sparks({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g stroke="#5fe08f" strokeWidth="4" strokeLinecap="round">
        <path d="M8 22 3 14" />
        <path d="m16 16 2-11" />
        <path d="m24 22 10-6" />
      </g>
    </svg>
  );
}

/** Hand-drawn underline below an accent word. */
export function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 14" preserveAspectRatio="none" className={className} aria-hidden>
      <path d="M3 10C50 3 120 2 197 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

const CX = 70;
const CY = 70;
const R = 54;
const point = (score: number, r = R) => {
  const a = Math.PI * (1 - score / 100);
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
};
const arc = (from: number, to: number) => {
  const a = point(from);
  const b = point(to);
  return `M${a.x.toFixed(2)} ${a.y.toFixed(2)} A${R} ${R} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
};

/**
 * Half-circle risk meter. The colour bands follow the real scoring thresholds
 * (MEDIUM_FROM, HIGH_FROM), so the needle lands in the band of the level.
 */
export function RiskGauge({ score, label, caption }: { score: number; label: ReactNode; caption?: ReactNode }) {
  const s = Math.max(0, Math.min(100, score));
  const tip = point(s, R - 14);
  const color = s >= HIGH_FROM ? "var(--stop)" : s >= MEDIUM_FROM ? "var(--wait)" : "var(--go)";
  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 140 80" className="w-44" role="img" aria-label={`${s} / 100`}>
        <g fill="none" strokeWidth="14">
          <path d={arc(0, MEDIUM_FROM - 1)} stroke="var(--go)" />
          <path d={arc(MEDIUM_FROM + 1, HIGH_FROM - 1)} stroke="var(--wait)" />
          <path d={arc(HIGH_FROM + 1, 100)} stroke="var(--stop)" />
        </g>
        <line x1={CX} y1={CY} x2={tip.x} y2={tip.y} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
        <circle cx={CX} cy={CY} r="6" fill="var(--ink)" />
      </svg>
      <p className="-mt-1 text-3xl font-extrabold">
        {s}
        <span className="text-base font-bold text-muted">/100</span>
      </p>
      <p className="font-bold" style={{ color }}>{label}</p>
      {caption && <p className="mt-1 text-xs text-muted">{caption}</p>}
    </div>
  );
}
