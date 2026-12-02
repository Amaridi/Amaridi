"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight, MapPin, Globe2 } from "lucide-react";
import type { PublicEvent } from "@/lib/events/types";
import { dayParts, fmtTime, techMeta } from "@/lib/format";

export function StatusPill({ state }: { state: PublicEvent["state"] }) {
  const map = {
    upcoming: ["Upcoming", "bg-g-blue"],
    live: ["Live now", "bg-g-green"],
    past: ["Completed", "bg-dim"],
    cancelled: ["Cancelled", "bg-g-red"],
  } as const;
  const [label, color] = map[state];
  return (
    <span className="chip !text-ink/80">
      <span className={`size-1.5 rounded-full ${color} ${state === "live" ? "animate-pulse" : ""}`} /> {label}
    </span>
  );
}

/** Card with a pointer-tracked spotlight and 3D tilt. */
export function EventCard({ event, index = 0 }: { event: PublicEvent; index?: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const rx = useSpring(0, { stiffness: 200, damping: 20 });
  const ry = useSpring(0, { stiffness: 200, damping: 20 });
  const spot = useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, rgb(66 133 244 / 0.14), transparent 60%)`;
  const d = dayParts(event.startsAt);
  const accent = techMeta(event.tags[0] ?? "").color;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, rotate: index % 2 ? 2 : -2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.92, filter: "blur(6px)" }}
      transition={{ duration: 0.7, delay: Math.min(index, 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}
      style={{ perspective: 900 }}
    >
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="h-full">
        <Link
          ref={ref}
          href={`/events/${event.slug}`}
          data-cursor="open"
          onPointerMove={(e) => {
            const r = ref.current!.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            mx.set(px * 100);
            my.set(py * 100);
            if (e.pointerType === "mouse") {
              rx.set((0.5 - py) * 6);
              ry.set((px - 0.5) * 8);
            }
          }}
          onPointerLeave={() => {
            rx.set(0);
            ry.set(0);
          }}
          className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border hairline bg-panel/70 transition-colors duration-500 hover:border-line-strong"
        >
          <motion.div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: spot }} />
          <div className="relative aspect-[16/9] overflow-hidden">
            {event.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.coverImage} alt="" loading="lazy" className="size-full object-cover opacity-80 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
            ) : (
              <div className="grid-bg relative size-full" style={{ background: `radial-gradient(circle at 30% 30%, ${accent}33, transparent 60%), #0b0d10` }}>
                <span className="display absolute bottom-3 left-4 text-6xl text-white/10">{event.type}</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-panel to-transparent" />
            <div className="absolute left-4 top-4 flex flex-col items-center rounded-xl bg-void/70 px-3 py-2 backdrop-blur">
              <span className="text-2xl font-semibold leading-none">{d.day}</span>
              <span className="font-mono text-[0.6rem] tracking-widest text-muted">{d.month}</span>
            </div>
            <div className="absolute right-4 top-4"><StatusPill state={event.state} /></div>
          </div>
          <div className="relative flex flex-1 flex-col gap-3 p-5">
            <p className="kicker !tracking-[0.12em]">{event.type} · {fmtTime(event.startsAt)}</p>
            <h3 className="text-xl font-semibold leading-tight tracking-tight">{event.title}</h3>
            {event.summary && <p className="line-clamp-2 text-sm text-muted">{event.summary}</p>}
            <div className="mt-auto flex items-center justify-between pt-3">
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                {event.online ? <Globe2 size={13} /> : <MapPin size={13} />}
                <span className="truncate">{event.online ? "Online" : event.venueName ?? event.city ?? "Venue TBA"}</span>
              </span>
              <span className="flex size-9 items-center justify-center rounded-full border hairline transition-all duration-500 group-hover:rotate-45 group-hover:border-white/40 group-hover:bg-white group-hover:text-black">
                <ArrowUpRight size={16} />
              </span>
            </div>
            {event.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {event.tags.slice(0, 3).map((t) => (
                  <span key={t} className="chip !h-6 !text-[0.62rem]" style={{ borderColor: `${techMeta(t).color}55` }}>
                    <span className="size-1 rounded-full" style={{ background: techMeta(t).color }} /> {techMeta(t).label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}
