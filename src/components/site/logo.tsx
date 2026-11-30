/** Brand mark: a small traffic light next to the word mark. */
export function TrafficLight({ className = "", active }: { className?: string; active?: "go" | "wait" | "stop" }) {
  const dot = (color: string, on: boolean) => (
    <span className="block size-[7px] rounded-full" style={{ background: color, opacity: active && !on ? 0.28 : 1 }} />
  );
  return (
    <span className={`inline-flex flex-col items-center gap-[3px] rounded-md bg-hero px-[5px] py-[5px] ${className}`} aria-hidden>
      {dot("var(--stop)", active === "stop")}
      {dot("var(--wait)", active === "wait")}
      {dot("var(--go)", active === "go")}
    </span>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-bold tracking-tight">
      <TrafficLight />
      <span className="text-lg">
        anzeigen<span className="text-brand">check</span>
      </span>
    </span>
  );
}
