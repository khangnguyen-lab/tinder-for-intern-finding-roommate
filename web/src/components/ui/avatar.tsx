import { cn, gradientFor, initials } from "@/lib/utils";

export function Avatar({
  name,
  url,
  size = 44,
  className,
}: {
  name?: string | null;
  url?: string | null;
  size?: number;
  className?: string;
}) {
  const src = url?.trim() || null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-cover bg-center font-semibold text-white",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        backgroundImage: src ? `url('${src}'), ${gradientFor(name || "?")}` : undefined,
        background: src ? undefined : gradientFor(name || "?"),
      }}
    >
      {!src ? initials(name) : null}
    </span>
  );
}

export function ScoreRing({ score, size = 46 }: { score: number; size?: number }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(score, 100) / 100);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} title={`${score}% compatible`}>
      <svg viewBox="0 0 46 46" fill="none" className="absolute inset-0">
        <circle cx="23" cy="23" r={r} strokeWidth="3.5" className="stroke-[var(--separator)]" />
        <circle
          cx="23"
          cy="23"
          r={r}
          strokeWidth="3.5"
          strokeLinecap="round"
          className="stroke-[var(--accent)]"
          strokeDasharray={c.toFixed(1)}
          strokeDashoffset={off.toFixed(1)}
          transform="rotate(-90 23 23)"
        />
      </svg>
      <span className="tnum text-[11px] font-bold">{score}</span>
    </div>
  );
}
