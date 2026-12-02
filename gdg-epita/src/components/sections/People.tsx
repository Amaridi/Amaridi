"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Mic } from "lucide-react";
import type { SpeakerRow } from "@/lib/db/schema";
import { SocialIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/Reveal";

export type SpeakerWithEvents = SpeakerRow & { events: { slug: string; title: string }[] };

export function People({ speakers, contactHref }: { speakers: SpeakerWithEvents[]; contactHref: string }) {
  if (!speakers.length)
    return (
      <Reveal className="relative overflow-hidden rounded-[28px] border hairline p-8 md:p-14">
        <div className="grid-bg grid-fade absolute inset-0 opacity-60" aria-hidden />
        <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <Mic className="mb-4 text-g-red" />
            <h3 className="text-3xl font-semibold tracking-tight">Our speaker wall is being built.</h3>
            <p className="mt-3 text-muted">Profiles appear here as speakers are confirmed by the organizers. Have something worth sharing — a project, a paper, a production war story?</p>
          </div>
          <a href={contactHref} target={contactHref.startsWith("http") ? "_blank" : undefined} rel="noopener" className="btn btn-primary">Propose a talk <ArrowUpRight size={16} /></a>
        </div>
      </Reveal>
    );

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {speakers.map((s, i) => (
        <Reveal key={s.id} from={i % 2 ? "bottom-right" : "bottom-left"} delay={(i % 4) * 0.08}>
          <article className="group relative overflow-hidden rounded-[24px] border hairline bg-panel/60">
            <div className="relative aspect-[4/5] overflow-hidden">
              {s.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.photo} alt={s.name} loading="lazy" className="size-full object-cover grayscale transition-all duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105 group-hover:grayscale-0" />
              ) : (
                <div className="grid-bg flex size-full items-center justify-center text-7xl font-semibold text-white/10">{s.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-void via-void/20 to-transparent" />
              <motion.div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-1.5 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                {s.expertise.slice(0, 3).map((x) => <span key={x} className="chip glass !text-ink">{x}</span>)}
              </motion.div>
            </div>
            <div className="p-5">
              <h3 className="text-lg font-semibold">{s.name}</h3>
              <p className="text-sm text-muted">{[s.role, s.company].filter(Boolean).join(" · ")}</p>
              {s.events.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {s.events.slice(0, 2).map((e) => (
                    <li key={e.slug}><Link href={`/events/${e.slug}`} className="line-clamp-1 font-mono text-[0.68rem] text-dim hover:text-ink">↳ {e.title}</Link></li>
                  ))}
                </ul>
              )}
              {s.links.length > 0 && (
                <div className="mt-4 flex gap-3 text-muted">
                  {s.links.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noopener" aria-label={`${s.name} on ${l.kind}`} className="hover:text-ink"><SocialIcon kind={l.kind} size={16} /></a>
                  ))}
                </div>
              )}
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
