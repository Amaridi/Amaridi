"use client";
import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Real-time countdown. Renders nothing until mounted to avoid hydration drift. */
export function Countdown({ to, compact = false }: { to: number; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <span className="block h-4" />;
  const diff = to - now;
  if (diff <= 0) return <span className="font-mono text-xs text-g-green">Happening now</span>;
  const p = parts(diff);
  if (compact)
    return (
      <span className="block font-mono text-xs tabular-nums text-muted">
        in {p.d}d {String(p.h).padStart(2, "0")}h {String(p.m).padStart(2, "0")}m {String(p.s).padStart(2, "0")}s
      </span>
    );
  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-label={`${p.d} days ${p.h} hours ${p.m} minutes left`}>
      {(["d", "h", "m", "s"] as const).map((k) => (
        <div key={k} className="glass flex w-16 flex-col items-center rounded-2xl py-3 sm:w-20">
          <span className="font-mono text-2xl tabular-nums sm:text-3xl">{String(p[k]).padStart(2, "0")}</span>
          <span className="kicker !text-[0.6rem]">{{ d: "days", h: "hours", m: "min", s: "sec" }[k]}</span>
        </div>
      ))}
    </div>
  );
}
