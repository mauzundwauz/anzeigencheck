import { HIGH_FROM, MEDIUM_FROM } from "@/lib/check/scoring";

/** Hand-drawn underline below an accent word. */
export function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 14" preserveAspectRatio="none" className={className} aria-hidden>
      <path d="M3 10C50 3 120 2 197 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/** Three short strokes, the "spark" next to visuals in the design. */
export function Sparks({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g stroke="#3fd47a" strokeWidth="4" strokeLinecap="round">
        <path d="M8 22 3 14" />
        <path d="m16 16 2-11" />
        <path d="m24 22 10-6" />
      </g>
    </svg>
  );
}

const CX = 70;
const CY = 68;
const R = 52;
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
 * Half-circle risk meter as in the design. The colour bands follow the real
 * scoring thresholds (MEDIUM_FROM, HIGH_FROM).
 */
export function RiskGauge({ score, label }: { score: number; label: string }) {
  const s = Math.max(0, Math.min(100, score));
  const tip = point(s, R - 6);
  const color = s >= HIGH_FROM ? "var(--stop)" : s >= MEDIUM_FROM ? "#d98a00" : "var(--go)";
  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 140 76" className="w-32" role="img" aria-label={`${s} %`}>
        <g fill="none" strokeWidth="13">
          <path d={arc(0, MEDIUM_FROM - 1)} stroke="#22a652" />
          <path d={arc(MEDIUM_FROM + 1, HIGH_FROM - 1)} stroke="#f2b51c" />
          <path d={arc(HIGH_FROM + 1, 74)} stroke="#f27a1c" />
          <path d={arc(75, 100)} stroke="#e02424" />
        </g>
        <line x1={CX} y1={CY} x2={tip.x} y2={tip.y} stroke="#c81e1e" strokeWidth="4" strokeLinecap="round" />
        <circle cx={CX} cy={CY} r="5" fill="#c81e1e" />
      </svg>
      <p className="font-display text-[26px] font-extrabold leading-none">{s} %</p>
      <p className="mt-1 font-display text-[14px] font-bold" style={{ color }}>{label}</p>
    </div>
  );
}
