"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { SocialIcon } from "@/components/icons";
import type { Settings } from "@/lib/content";

const WORD = "GDG EPITA";
const COLORS = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];

export function Footer({ settings }: { settings: Settings }) {
  const reduce = useReducedMotion();
  return (
    <footer className="relative overflow-hidden border-t hairline bg-void pt-20">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="kicker mb-4">Google Developer Group on Campus</p>
          <p className="max-w-md text-muted">
            A student-led community at EPITA Paris for everyone curious about Google technologies — from first line of code to production.
          </p>
          {settings.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`} className="mt-6 inline-block text-lg underline decoration-line-strong underline-offset-4 hover:decoration-g-blue">
              {settings.contactEmail}
            </a>
          )}
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          <p className="kicker mb-2">Explore</p>
          <Link href="/events" className="text-muted hover:text-ink">All events</Link>
          <Link href="/#community" className="text-muted hover:text-ink">Community</Link>
          <Link href="/#projects" className="text-muted hover:text-ink">Projects</Link>
          <a href="/api/events.ics" className="text-muted hover:text-ink">Subscribe (iCal)</a>
          <Link href="/admin" className="text-muted hover:text-ink">Organizers</Link>
        </nav>
        <div className="flex flex-col gap-2 text-sm">
          <p className="kicker mb-2">Follow</p>
          {settings.socials.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener" className="flex items-center gap-2 text-muted hover:text-ink">
              <SocialIcon kind={s.kind} size={15} /> {s.label}
            </a>
          ))}
        </div>
      </div>

      <div className="mt-20 select-none px-4" aria-hidden>
        <div className="group flex justify-center whitespace-nowrap text-[18.5vw] font-semibold leading-[0.8] tracking-[-0.06em]">
          {WORD.split("").map((ch, i) => (
            <motion.span
              key={i}
              className="inline-block transition-[font-variation-settings,color] duration-700 ease-[var(--ease-out-expo)] hover:[font-variation-settings:'wght'_900,'wdth'_80]"
              style={{ fontVariationSettings: "'wght' 500, 'wdth' 110", color: "transparent", WebkitTextStroke: "1px rgb(255 255 255 / 0.14)" }}
              initial={reduce ? false : { y: "60%", opacity: 0 }}
              whileInView={{ y: "0%", opacity: 1 }}
              whileHover={{ color: COLORS[i % 4], y: "-6%" }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            >
              {ch === " " ? " " : ch}
            </motion.span>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 border-t hairline px-6 py-6 text-xs text-dim md:flex-row md:justify-between">
        <p>© {new Date().getFullYear()} GDG on Campus EPITA. Independent student community; not an official Google product. Google and related marks are trademarks of Google LLC.</p>
        <p className="font-mono">
          {/* psst: try the Konami code */}
          <span title="↑ ↑ ↓ ↓ ← → ← → B A">built with &lt;/&gt; at EPITA</span>
        </p>
      </div>
    </footer>
  );
}
