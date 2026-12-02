"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Magnetic } from "@/components/motion/Magnetic";
import { onReady } from "@/components/layout/Loader";
import { ParticleField } from "./particles";
import { Countdown } from "@/components/events/Countdown";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

/** Final geometry of the GDG brackets, in % of a 2:1 box (derived from a 120×60 viewBox). */
const BARS = [
  { color: "#EA4335", left: 23.33, top: 33.33, rot: -35.5, depth: "far" },
  { color: "#4285F4", left: 23.33, top: 66.67, rot: 35.5, depth: "near" },
  { color: "#FBBC04", left: 76.67, top: 33.33, rot: 35.5, depth: "near" },
  { color: "#34A853", left: 76.67, top: 66.67, rot: -35.5, depth: "far" },
] as const;

/** Entry trajectories, in viewport units relative to each bar's final position. */
const PATHS: { x: number; y: number }[][] = [
  [{ x: 0.75, y: -0.85 }, { x: 0.35, y: -0.05 }, { x: -0.18, y: 0.22 }, { x: 0, y: 0 }], // top-right, loops under, back up
  [{ x: -0.85, y: 0.75 }, { x: -0.1, y: 0.42 }, { x: 0.22, y: 0.05 }, { x: 0, y: 0 }], // bottom-left, sweeps behind headline
  [{ x: -0.95, y: -0.55 }, { x: -0.25, y: -0.38 }, { x: 0.15, y: -0.12 }, { x: 0, y: 0 }], // left edge, high arc
  [{ x: 0.9, y: 0.8 }, { x: 0.05, y: 0.5 }, { x: -0.25, y: 0.1 }, { x: 0, y: 0 }], // bottom-right, orbital swing
];

const SATELLITES = ["Gemini", "Android", "Flutter", "Firebase", "Cloud", "Web", "</>"];

type NextEvent = { title: string; slug: string; startsAt: number } | null;

export function Hero({ headline, statement, joinUrl, nextEvent }: { headline: string; statement: string; joinUrl: string; nextEvent: NextEvent }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = headline.split("\n");

  useEffect(() => {
    const el = root.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const field = new ParticleField(canvas.current!, { count: mobile ? 55 : 150, links: !mobile });
    const focusOnMark = () => {
      const box = el.querySelector<HTMLElement>("[data-mark-box]")!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      field.setFocus(box.left - r.left + box.width / 2, box.top - r.top + box.height / 2);
    };
    focusOnMark();
    const q = gsap.utils.selector(el);
    const bars = q<HTMLElement>("[data-bar]");
    const chars = q<HTMLElement>("[data-char]");
    let pointerFrame = 0;
    let visible = true;

    const ctx = gsap.context(() => {
      gsap.set(bars, { xPercent: -50, yPercent: -50, rotation: (i) => BARS[i].rot });

      if (reduce) {
        field.still();
        gsap.set(q("[data-reveal]"), { opacity: 1, y: 0 });
        gsap.set(chars, { opacity: 1, filter: "none" });
        return;
      }

      // initial off-screen state
      const vw = innerWidth, vh = innerHeight;
      bars.forEach((b, i) => {
        const p0 = PATHS[i][0];
        gsap.set(b, { x: p0.x * vw, y: p0.y * vh, rotation: BARS[i].rot + (i % 2 ? -260 : 220), scale: BARS[i].depth === "near" ? 2.4 : 0.35, opacity: 0, zIndex: BARS[i].depth === "near" ? 30 : 1 });
      });
      gsap.set(chars, { opacity: 0, yPercent: 40, filter: "blur(12px)", "--w": 100 });
      gsap.set(q("[data-reveal]"), { opacity: 0, y: 30 });
      gsap.set(q("[data-sat]"), { opacity: 0, scale: 0 });
      gsap.set(q("[data-orbit]"), { opacity: 0, scale: 0.6, rotateX: 70 });
      gsap.set(q("[data-shock]"), { scale: 0, opacity: 0 });

      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.inOut" } });
      tl.add(() => field.start(), 0);

      bars.forEach((b, i) => {
        const pts = PATHS[i].slice(1).map((p) => ({ x: p.x * vw, y: p.y * vh }));
        const last = { x: 0, y: 0 };
        tl.to(b, {
          motionPath: { path: pts, curviness: 1.4 },
          rotation: BARS[i].rot,
          scale: 1,
          opacity: 1,
          duration: 1.9 + i * 0.12,
          ease: "power4.inOut",
          onUpdate() {
            if (mobile) return;
            // velocity-based motion blur
            const x = Number(gsap.getProperty(b, "x"));
            const y = Number(gsap.getProperty(b, "y"));
            const v = Math.hypot(x - last.x, y - last.y);
            last.x = x;
            last.y = y;
            b.style.filter = v > 2 ? `blur(${Math.min(9, v / 7).toFixed(1)}px)` : "none";
          },
          onComplete: () => void (b.style.filter = "none"),
        }, 0.15 + i * 0.14);
        // depth swap: "far" bars come to the front only once they've crossed behind the headline
        tl.set(b, { zIndex: 30 }, 1.6);
      });

      // ignition: mark settles with a spring, shockwave + particle pulse
      tl.to(q("[data-mark]"), { scale: 1.08, duration: 0.18, ease: "power2.out" }, 2.25)
        .to(q("[data-mark]"), { scale: 1, duration: 1.1, ease: "elastic.out(1, 0.35)" }, 2.43)
        .fromTo(q("[data-shock]"), { scale: 0.2, opacity: 0.7 }, { scale: 9, opacity: 0, duration: 1.6, ease: "expo.out", immediateRender: false }, 2.3)
        .add(() => field.pulse(), 2.3)
        .to(q("[data-orbit]"), { opacity: 1, scale: 1, rotateX: 68, duration: 1.6, stagger: 0.12, ease: "expo.out" }, 2.3)
        .to(q("[data-glow]"), { opacity: 1, duration: 2 }, 2.2);

      // headline: progressive, per character, weight blooms from hairline to bold
      tl.to(chars, { opacity: 1, yPercent: 0, filter: "blur(0px)", duration: 1, stagger: 0.035, ease: "expo.out" }, 2.35)
        .to(chars, { "--w": 560, duration: 1.4, stagger: 0.035, ease: "power2.out" }, 2.45)
        .to(q("[data-reveal]"), { opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: "expo.out" }, 2.9);

      // satellites drop into orbit on curved paths
      q<HTMLElement>("[data-sat]").forEach((s, i) => {
        const ang = (i / SATELLITES.length) * Math.PI * 2;
        tl.fromTo(s,
          { x: Math.cos(ang) * vw * 0.6, y: Math.sin(ang) * vh * 0.6 },
          { x: 0, y: 0, opacity: 1, scale: 1, duration: 1.6, ease: "expo.out", motionPath: { path: [{ x: Math.cos(ang + 0.9) * vw * 0.25, y: Math.sin(ang + 0.9) * vh * 0.25 }, { x: 0, y: 0 }], curviness: 1.6 } },
          2.6 + i * 0.07);
      });

      const unready = onReady(() => tl.play());

      // scroll choreography: the mark explodes outward, the headline lifts away
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 } })
        .to(q("[data-bar-wrap]"), { x: (i) => [-1, -1, 1, 1][i] * vw * 0.35, y: (i) => [-1, 1, -1, 1][i] * vh * 0.25, rotation: (i) => [-40, 30, 40, -30][i], ease: "none" }, 0)
        .to(q("[data-stage]"), { scale: 1.35, yPercent: -10, ease: "none" }, 0)
        .to(q("[data-content]"), { yPercent: -35, opacity: 0, ease: "none" }, 0)
        .to(canvas.current, { opacity: 0.25, ease: "none" }, 0);

      return () => unready();
    }, el);

    // interactive typography: weight & width respond to pointer proximity
    const onMove = (e: PointerEvent) => {
      field.setPointer(e.clientX - el.getBoundingClientRect().left, e.clientY - el.getBoundingClientRect().top);
      if (reduce || e.pointerType !== "mouse") return;
      cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => {
        for (const c of chars) {
          const r = c.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          const f = Math.max(0, 1 - d / 260);
          c.style.setProperty("--hw", String(Math.round(f * 340)));
          c.style.setProperty("--hd", String(Math.round(f * -22)));
        }
      });
    };
    const onLeave = () => {
      field.setPointer(-9999, -9999);
      for (const c of chars) {
        c.style.setProperty("--hw", "0");
        c.style.setProperty("--hd", "0");
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (reduce) return;
      if (visible && !document.hidden) field.start();
      else field.stop();
    });
    io.observe(el);
    const onVis = () => (document.hidden || !visible ? field.stop() : !reduce && field.start());
    const onResize = () => (field.resize(), focusOnMark());
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    addEventListener("resize", onResize);

    return () => {
      ctx.revert();
      field.stop();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("resize", onResize);
    };
  }, []);

  let charIndex = 0;
  return (
    <section ref={root} className="noise relative flex h-[100svh] min-h-[640px] flex-col overflow-hidden" aria-labelledby="hero-title">
      {/* background layers */}
      <div className="grid-bg grid-fade absolute inset-0" aria-hidden />
      <div data-glow className="pointer-events-none absolute inset-0 opacity-0" aria-hidden>
        <div className="absolute left-[18%] top-[18%] size-[42vmax] rounded-full bg-g-blue/20 blur-[120px]" />
        <div className="absolute right-[10%] top-[30%] size-[30vmax] rounded-full bg-g-red/12 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[40%] size-[34vmax] rounded-full bg-g-green/12 blur-[120px]" />
      </div>
      <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden />

      {/* content column: identity mark + copy, vertically centered */}
      <div data-content-wrap className="relative z-20 mx-auto flex w-full max-w-[1400px] flex-1 flex-col items-center justify-center px-5 pb-8 pt-24 text-center">
        <div data-stage className="pointer-events-none relative mb-7 md:mb-9" style={{ perspective: "1200px" }} aria-hidden>
          <div data-mark-box className="relative" style={{ width: "clamp(150px, min(22vw, 22svh), 250px)", aspectRatio: "2 / 1" }}>
            {[2.1, 3.1, 4.3].map((s, i) => (
              <div key={i} data-orbit className="absolute left-1/2 top-1/2 rounded-full border border-white/[0.07]" style={{ width: `${s * 100}%`, aspectRatio: "1", marginLeft: `${-s * 50}%`, marginTop: `${-s * 50}%`, transformStyle: "preserve-3d" }}>
                <div className="size-full animate-[spin_40s_linear_infinite]" style={{ animationDuration: `${30 + i * 18}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
                  <span className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: ["#4285F4", "#FBBC04", "#34A853"][i], boxShadow: `0 0 12px ${["#4285F4", "#FBBC04", "#34A853"][i]}` }} />
                </div>
              </div>
            ))}
            <div data-shock className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 opacity-0" />
            <div data-mark className="absolute inset-0">
              {BARS.map((b, i) => (
                <div key={i} data-bar-wrap className="absolute inset-0" style={{ zIndex: b.depth === "near" ? 30 : 1 }}>
                  <div
                    data-bar
                    className="absolute rounded-full will-change-transform"
                    style={{ left: `${b.left}%`, top: `${b.top}%`, width: "37.8%", height: "18.3%", background: b.color, boxShadow: `0 0 40px ${b.color}66, inset 0 1px 0 rgb(255 255 255 / 0.35)` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* satellites orbit wide, behind the copy, large screens only */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-0 animate-[spin_120s_linear_infinite] max-xl:hidden" aria-hidden>
          {SATELLITES.map((s, i) => {
            const a = (i / SATELLITES.length) * 360 + 20;
            return (
              <div key={s} className="absolute left-0 top-0" style={{ transform: `rotate(${a}deg) translateX(min(44vw, 640px)) rotate(${-a}deg)` }}>
                <div className="animate-[spin_120s_linear_infinite_reverse]">
                  <span data-sat className="chip glass block -translate-x-1/2 -translate-y-1/2 opacity-70 !text-ink/70">{s}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div data-content className="flex flex-col items-center">
        <p data-reveal className="kicker mb-5 flex items-center gap-3">
          <span className="g-bar inline-block h-[3px] w-8 shrink-0 rounded-full" /> <span className="max-sm:hidden">Google Developer Group on Campus · EPITA Paris</span><span className="sm:hidden">GDG on Campus · EPITA</span>
        </p>
        <h1 id="hero-title" className="text-[clamp(3.2rem,min(11vw,15svh),10.5rem)] leading-[0.86] tracking-[-0.055em]" aria-label={lines.join(" ")}>
          {lines.map((line, li) => (
            <span key={li} className="block whitespace-nowrap" aria-hidden>
              {line.split("").map((ch) => {
                const i = charIndex++;
                return (
                  <span
                    key={i}
                    data-char
                    className="inline-block will-change-transform"
                    style={{ fontVariationSettings: "'wght' calc(var(--w, 560) + var(--hw, 0)), 'wdth' calc(108 + var(--hd, 0))", transition: "font-variation-settings 0.5s cubic-bezier(.16,1,.3,1)" }}
                  >
                    {ch === " " ? " " : ch}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
        <p data-reveal className="mt-6 max-w-xl text-balance text-base text-muted md:text-lg">{statement}</p>
        <div data-reveal className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Magnetic>
            <Link href="#events" className="btn btn-primary" data-cursor="explore">
              Explore events <ArrowDownRight size={18} />
            </Link>
          </Magnetic>
          <Magnetic>
            <a href={joinUrl} target="_blank" rel="noopener" className="btn btn-ghost" data-cursor="join">
              Join the community <ArrowUpRight size={18} />
            </a>
          </Magnetic>
        </div>
        {nextEvent && (
          <Link data-reveal href={`/events/${nextEvent.slug}`} className="glass group mt-8 flex max-w-full items-center gap-4 rounded-full py-2 pl-2 pr-5 text-left text-sm">
            <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-g-green/15">
              <span className="absolute size-2 rounded-full bg-g-green" />
              <span className="absolute size-2 animate-pulse-ring rounded-full bg-g-green" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">Next: {nextEvent.title}</span>
              <Countdown to={nextEvent.startsAt} compact />
            </span>
          </Link>
        )}
        </div>
      </div>
    </section>
  );
}
