"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Settings } from "@/lib/content";
import type { PublicEvent } from "@/lib/events/types";
import { SocialIcon } from "@/components/icons";
import { Magnetic } from "@/components/motion/Magnetic";
import { SplitText } from "@/components/motion/SplitText";
import { Reveal } from "@/components/motion/Reveal";
import { fmtDate } from "@/lib/format";
import { Newsletter } from "./Newsletter";

const BENEFITS = [
  ["Learn by building", "Workshops and study jams where you ship real things with Google technologies."],
  ["Meet your people", "Students, alumni and engineers who care about the same problems you do."],
  ["Get on stage", "Lead a workshop, give a talk, mentor a team — we help you prepare."],
  ["Free, always", "Every event is free for members. Joining takes one click on GDG Community."],
];

export function Join({ settings, upcoming }: { settings: Settings; upcoming: PublicEvent[] }) {
  return (
    <section id="join" className="relative overflow-hidden px-5 py-28 md:py-40" aria-labelledby="join-title">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/2 top-1/3 size-[70vmax] -translate-x-1/2 animate-spin-slow rounded-full opacity-30" style={{ background: "conic-gradient(from 0deg, #4285F433, #EA433522, #FBBC0422, #34A85333, #4285F433)", filter: "blur(100px)" }} />
        <div className="grid-bg grid-fade absolute inset-0" />
      </div>
      <div className="relative mx-auto max-w-[1400px]">
        <p className="kicker mb-6 flex items-center gap-3"><span className="font-mono text-ink">08</span><span className="h-px w-10 bg-line-strong" />Join the community</p>
        <SplitText as="h2" text={"Your next build\nstarts here."} className="display text-[clamp(3rem,10vw,9.5rem)]" />
        <div className="mt-12 flex flex-wrap gap-3">
          <Magnetic strength={0.5}>
            <a id="join-title" href={settings.joinUrl} target="_blank" rel="noopener" className="btn btn-primary !h-16 !px-9 text-lg" data-cursor="join">
              Become a member <ArrowUpRight />
            </a>
          </Magnetic>
          <Magnetic>
            <Link href="/events" className="btn btn-ghost !h-16 !px-9 text-lg">See all events</Link>
          </Magnetic>
        </div>

        <div className="mt-24 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <ul className="grid gap-px overflow-hidden rounded-[28px] border hairline bg-line sm:grid-cols-2">
            {BENEFITS.map(([t, d], i) => (
              <Reveal as="li" key={t} from="bottom" delay={i * 0.08} className="bg-void p-7">
                <span className="mb-6 block h-1 w-8 rounded-full" style={{ background: ["#4285F4", "#EA4335", "#FBBC04", "#34A853"][i] }} />
                <h3 className="text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted">{d}</p>
              </Reveal>
            ))}
          </ul>
          <div className="flex flex-col gap-10">
            <Newsletter />
            {upcoming.length > 0 && (
              <div>
                <p className="kicker mb-3">Coming up</p>
                <ul className="divide-y divide-line border-y hairline">
                  {upcoming.slice(0, 3).map((e) => (
                    <li key={e.id}>
                      <Link href={`/events/${e.slug}`} className="group flex items-center justify-between gap-4 py-4">
                        <span><span className="font-mono text-xs text-muted">{fmtDate(e.startsAt)}</span><span className="block font-medium">{e.title}</span></span>
                        <ArrowUpRight size={18} className="shrink-0 transition-transform group-hover:rotate-45" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <p className="kicker mb-3">Find us</p>
              <div className="flex flex-wrap gap-2">
                {settings.socials.map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noopener" className="chip !h-10 !px-4 !text-sm hover:!text-ink"><SocialIcon kind={s.kind} size={15} /> {s.label}</a>
                ))}
                {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`} className="chip !h-10 !px-4 !text-sm hover:!text-ink">✉ {settings.contactEmail}</a>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
