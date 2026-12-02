"use client";
import { motion, useReducedMotion } from "motion/react";
import type { PublicEvent } from "@/lib/events/types";

/** Events per month over the last 18 months + next 6 — derived only from published events. */
export function ActivityChart({ events }: { events: PublicEvent[] }) {
  const reduce = useReducedMotion();
  const now = new Date();
  const months = Array.from({ length: 24 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 17 + i, 1));
  const counts = months.map((m) => events.filter((e) => {
    const d = new Date(e.startsAt);
    return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth() && e.state !== "cancelled";
  }).length);
  const max = Math.max(1, ...counts);
  return (
    <div className="rounded-[28px] border hairline p-6">
      <div className="mb-6 flex items-baseline justify-between">
        <p className="kicker">Activity · events per month</p>
        <p className="font-mono text-xs text-dim">live from published events</p>
      </div>
      <div className="flex h-40 items-end gap-1.5" role="img" aria-label={`Event activity over 24 months, peak of ${max} per month`}>
        {months.map((m, i) => {
          const future = m > now && !(m.getMonth() === now.getMonth() && m.getFullYear() === now.getFullYear());
          return (
            <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
              <motion.div
                className={`w-full rounded-t-[3px] ${counts[i] ? (future ? "bg-g-blue" : "bg-ink/80") : "bg-white/[0.05]"}`}
                initial={reduce ? false : { height: 0 }}
                whileInView={{ height: `${counts[i] ? (counts[i] / max) * 100 : 3}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 font-mono text-[0.6rem] text-void opacity-0 transition-opacity group-hover:opacity-100">
                {m.toLocaleDateString("en-GB", { month: "short", year: "2-digit" })}: {counts[i]}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between font-mono text-[0.6rem] text-dim">
        <span>{months[0].toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>
        <span>today</span>
        <span>{months.at(-1)!.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>
      </div>
    </div>
  );
}
