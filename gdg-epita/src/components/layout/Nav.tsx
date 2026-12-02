"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { GdgMark } from "@/components/icons";
import { Magnetic } from "@/components/motion/Magnetic";

const LINKS = [
  { href: "/#events", label: "Events" },
  { href: "/#community", label: "Community" },
  { href: "/#activities", label: "What we do" },
  { href: "/#people", label: "People" },
  { href: "/#projects", label: "Projects" },
];

export function Nav({ joinUrl }: { joinUrl: string }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 400 && !open);
    setScrolled(y > 40);
  });
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        animate={{ y: hidden ? "-110%" : "0%" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className={`mx-3 mt-3 flex h-14 items-center justify-between rounded-full px-3 pl-5 transition-[background,border-color] duration-500 md:mx-6 min-[1460px]:mx-auto min-[1460px]:max-w-[1400px] ${scrolled || open ? "glass" : "border border-transparent"}`}>
          <Link href="/" className="group flex items-center gap-3" aria-label="GDG on Campus EPITA — home" data-cursor="home">
            <GdgMark size={34} className="transition-transform duration-500 group-hover:scale-110" />
            <span className="flex flex-col leading-none">
              <span className="text-[0.95rem] font-semibold tracking-tight">GDG on Campus</span>
              <span className="font-mono text-[0.62rem] tracking-[0.2em] text-muted">EPITA · PARIS</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="group relative overflow-hidden rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-ink">
                <span className="relative block transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-[130%]">{l.label}</span>
                <span aria-hidden className="absolute inset-x-4 top-2 block translate-y-[130%] text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-y-0">{l.label}</span>
              </Link>
            ))}
            <Link href="/events" className="rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-ink">All events</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Magnetic className="hidden sm:block">
              <a href={joinUrl} target="_blank" rel="noopener" className="btn btn-primary !h-10 !px-5 text-sm" data-cursor="join">
                Join the chapter
              </a>
            </Magnetic>
            <button
              className="relative flex size-10 items-center justify-center rounded-full border border-line-strong lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              <span className={`absolute h-px w-4 bg-ink transition-transform duration-500 ${open ? "rotate-45" : "-translate-y-1"}`} />
              <span className={`absolute h-px w-4 bg-ink transition-transform duration-500 ${open ? "-rotate-45" : "translate-y-1"}`} />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col justify-between bg-void/95 px-6 pb-10 pt-28 backdrop-blur-xl lg:hidden"
            initial={{ clipPath: "circle(0% at 92% 6%)" }}
            animate={{ clipPath: "circle(150% at 92% 6%)" }}
            exit={{ clipPath: "circle(0% at 92% 6%)" }}
            transition={{ duration: 0.8, ease: [0.85, 0, 0.15, 1] }}
          >
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {[...LINKS, { href: "/events", label: "All events" }].map((l, i) => (
                <motion.div key={l.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="display block py-2 text-5xl">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <a href={joinUrl} target="_blank" rel="noopener" className="btn btn-primary w-full justify-center">Join the chapter</a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
