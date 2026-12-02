"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { PublicEvent } from "@/lib/events/types";
import { fmtRange, techMeta } from "@/lib/format";
import { Countdown } from "./Countdown";
import { StatusPill } from "./EventCard";
import { Magnetic } from "@/components/motion/Magnetic";

/** Large hero-style card for the next featured event, with parallax cover. */
export function FeaturedEvent({ event }: { event: PublicEvent }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  const accent = techMeta(event.tags[0] ?? "ai").color;
  return (
    <motion.div
      ref={ref}
      className="relative mb-16 overflow-hidden rounded-[32px] border hairline"
      initial={{ clipPath: "inset(12% 8% 12% 8% round 32px)", opacity: 0 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0% round 32px)", opacity: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div className="absolute inset-[-12%_0]" style={{ y }}>
        {event.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.coverImage} alt="" className="size-full object-cover opacity-50" />
        ) : (
          <div className="grid-bg size-full" style={{ background: `radial-gradient(circle at 75% 30%, ${accent}40, transparent 55%), radial-gradient(circle at 10% 90%, #EA433522, transparent 50%), #0b0d10` }} />
        )}
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/20" />
      <div className="relative grid gap-10 p-7 md:p-14 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="chip !border-g-yellow/50 !text-g-yellow">★ Featured</span>
            <StatusPill state={event.state} />
            <span className="chip">{event.type}</span>
          </div>
          <h3 className="display text-[clamp(2.2rem,5vw,4.6rem)]">{event.title}</h3>
          {event.summary && <p className="mt-5 max-w-2xl text-muted md:text-lg">{event.summary}</p>}
          <p className="mt-6 font-mono text-sm">{fmtRange(event.startsAt, event.endsAt)}</p>
          {(event.venueName || event.online) && <p className="mt-2 flex items-center gap-2 text-sm text-muted"><MapPin size={14} /> {event.online ? "Online" : event.venueName}</p>}
        </div>
        <div className="flex flex-col gap-6 lg:items-end">
          {event.state === "upcoming" && <Countdown to={event.startsAt} />}
          <div className="flex flex-wrap gap-3">
            {event.registrationUrl && (
              <Magnetic>
                <a href={event.registrationUrl} target="_blank" rel="noopener" className="btn btn-primary" data-cursor="register">Register <ArrowUpRight size={16} /></a>
              </Magnetic>
            )}
            <Link href={`/events/${event.slug}`} className="btn btn-ghost">Details</Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
