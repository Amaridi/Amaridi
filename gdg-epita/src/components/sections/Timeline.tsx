"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PublicEvent } from "@/lib/events/types";
import { dayParts } from "@/lib/format";
import { Reveal } from "@/components/motion/Reveal";

gsap.registerPlugin(ScrollTrigger);

/** Chronological spine that draws itself as you scroll, with a "now" marker between past and future. */
export function Timeline({ events }: { events: PublicEvent[] }) {
  const root = useRef<HTMLDivElement>(null);
  const items = [...events].filter((e) => e.state !== "cancelled").sort((a, b) => a.startsAt - b.startsAt);
  const nowIndex = items.findIndex((e) => e.state !== "past");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-spine]", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "bottom 60%", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  if (!items.length) return <p className="text-muted">The timeline fills itself as events are published.</p>;

  return (
    <div ref={root} className="relative">
      <div className="absolute bottom-0 left-4 top-0 w-px bg-line md:left-1/2" aria-hidden />
      <div data-spine className="g-bar absolute bottom-0 left-4 top-0 w-px origin-top md:left-1/2" style={{ background: "linear-gradient(#4285F4,#EA4335,#FBBC04,#34A853)" }} aria-hidden />
      <ol className="relative space-y-10">
        {items.map((e, i) => {
          const d = dayParts(e.startsAt);
          const left = i % 2 === 0;
          return (
            <li key={e.id} className="relative">
              {i === nowIndex && (
                <div className="relative mb-10 flex items-center gap-3 pl-12 md:justify-center md:pl-0">
                  <span className="absolute left-4 size-3 -translate-x-1/2 rounded-full bg-g-green shadow-[0_0_20px_#34A853] md:left-1/2" />
                  <span className="chip !border-g-green/50 !text-g-green md:ml-0 md:translate-x-[calc(50%+1.5rem)]">NOW</span>
                </div>
              )}
              <span className={`absolute left-4 top-6 size-2.5 -translate-x-1/2 rounded-full border-2 border-void md:left-1/2 ${e.state === "past" ? "bg-dim" : "bg-g-blue"}`} />
              <Reveal from={left ? "left" : "right"} className={`pl-12 md:w-1/2 md:pl-0 ${left ? "md:pr-14 md:text-right" : "md:ml-auto md:pl-14"}`}>
                <Link href={`/events/${e.slug}`} className="group inline-block max-w-md text-left">
                  <span className={`flex items-baseline gap-3 ${left ? "md:justify-end" : ""}`}>
                    <span className="font-mono text-3xl tabular-nums">{d.day}</span>
                    <span className="kicker">{d.month} {d.year}</span>
                  </span>
                  <span className="mt-1 block text-xl font-semibold leading-snug tracking-tight transition-colors group-hover:text-g-blue">{e.title}</span>
                  <span className="mt-1 block text-sm text-muted">{e.type}{e.venueName ? ` · ${e.venueName}` : ""}</span>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
