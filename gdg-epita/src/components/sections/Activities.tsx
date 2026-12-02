"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ACTS = [
  { n: "01", title: "Technical workshops", text: "Hands-on sessions where you leave with working code: Gemini APIs, Firebase backends, Flutter apps, Cloud deployments.", color: "#4285F4", art: "terminal" },
  { n: "02", title: "Talks & conferences", text: "Engineers, researchers and Google Developer Experts share what they build — and what broke along the way.", color: "#EA4335", art: "waves" },
  { n: "03", title: "Study Jams", text: "Guided learning tracks run in small groups, from fundamentals to certification-level skills.", color: "#FBBC04", art: "grid" },
  { n: "04", title: "Hackathons", text: "Intense build sprints. Form a team, pick a problem, ship a prototype, pitch it to a jury.", color: "#34A853", art: "clock" },
  { n: "05", title: "Networking", text: "Meet the students, alumni and professionals who share your obsessions. Most good projects start with a conversation.", color: "#4285F4", art: "nodes" },
  { n: "06", title: "Open source", text: "Community projects on GitHub, open to every member — real code review, real issues, real impact.", color: "#EA4335", art: "branch" },
] as const;

function Art({ kind, color }: { kind: (typeof ACTS)[number]["art"]; color: string }) {
  const common = "absolute inset-0 size-full";
  switch (kind) {
    case "terminal":
      return (
        <div className="absolute inset-6 flex flex-col gap-2 rounded-xl border hairline bg-void/80 p-4 font-mono text-[0.7rem] text-muted">
          <div className="mb-2 flex gap-1.5">{["#EA4335", "#FBBC04", "#34A853"].map((c) => <span key={c} className="size-2 rounded-full" style={{ background: c }} />)}</div>
          <p><span style={{ color }}>$</span> npm create gemini-app</p>
          <p className="text-dim">✔ project scaffolded</p>
          <p><span style={{ color }}>$</span> firebase deploy</p>
          <p className="flex items-center gap-1 text-dim">deploying<span className="inline-block h-3 w-1.5 animate-pulse" style={{ background: color }} /></p>
        </div>
      );
    case "waves":
      return (
        <svg viewBox="0 0 200 120" className={common}>
          {Array.from({ length: 28 }, (_, i) => (
            <rect key={i} x={10 + i * 6.5} y={60} width={3} height={4} rx={1.5} fill={color} opacity={0.85}>
              <animate attributeName="height" values={`4;${20 + ((i * 37) % 60)};4`} dur={`${1 + (i % 5) * 0.2}s`} repeatCount="indefinite" />
              <animate attributeName="y" values={`58;${58 - (10 + ((i * 37) % 60) / 2)};58`} dur={`${1 + (i % 5) * 0.2}s`} repeatCount="indefinite" />
            </rect>
          ))}
        </svg>
      );
    case "grid":
      return (
        <svg viewBox="0 0 200 120" className={common}>
          {Array.from({ length: 40 }, (_, i) => (
            <rect key={i} x={30 + (i % 10) * 14} y={20 + Math.floor(i / 10) * 20} width={10} height={14} rx={2} fill={color}>
              <animate attributeName="opacity" values="0.1;1;0.1" dur="3s" begin={`${(i % 10) * 0.12 + Math.floor(i / 10) * 0.3}s`} repeatCount="indefinite" />
            </rect>
          ))}
        </svg>
      );
    case "clock":
      return (
        <svg viewBox="0 0 200 120" className={common}>
          <circle cx="100" cy="60" r="42" fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="6" />
          <circle cx="100" cy="60" r="42" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray="264" transform="rotate(-90 100 60)">
            <animate attributeName="stroke-dashoffset" values="264;0" dur="6s" repeatCount="indefinite" />
          </circle>
          <text x="100" y="66" textAnchor="middle" fill="#eef0f3" fontSize="18" fontFamily="var(--font-mono)">24:00</text>
        </svg>
      );
    case "nodes": {
      const pts = [[40, 30], [100, 20], [160, 40], [60, 90], [130, 95], [100, 60], [175, 85], [20, 70]];
      return (
        <svg viewBox="0 0 200 120" className={common}>
          {pts.map((a, i) => pts.slice(i + 1).filter((_, j) => (i + j) % 3 === 0).map((b, j) => <line key={`${i}-${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgb(255 255 255 / .15)" />))}
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 5 ? 6 : 3.5} fill={i === 5 ? color : "#eef0f3"}>
              <animate attributeName="r" values={`${i === 5 ? 6 : 3.5};${i === 5 ? 8 : 5};${i === 5 ? 6 : 3.5}`} dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </svg>
      );
    }
    case "branch":
      return (
        <svg viewBox="0 0 200 120" className={common} fill="none" strokeWidth="3" strokeLinecap="round">
          <path d="M20 60 H180" stroke="rgb(255 255 255 / .25)" />
          <path d="M50 60 C70 60 70 30 90 30 H130 C150 30 150 60 170 60" stroke={color} strokeDasharray="200">
            <animate attributeName="stroke-dashoffset" values="200;0" dur="3s" repeatCount="indefinite" />
          </path>
          {[20, 50, 90, 130, 170].map((x, i) => <circle key={x} cx={x} cy={i === 2 || i === 3 ? 30 : 60} r="5" fill="#050607" stroke={i === 2 || i === 3 ? color : "#eef0f3"} />)}
        </svg>
      );
  }
}

/**
 * Desktop: the section pins and the panels travel horizontally (scroll-driven).
 * Mobile / reduced motion: a natural vertical stack — no scroll hijacking.
 */
export function Activities() {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const distance = () => track.current!.scrollWidth - innerWidth + 48;
      const tween = gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: section.current, pin: true, scrub: 0.8, start: "top top", end: () => `+=${distance()}`, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      // each panel rotates/lifts in as it enters from the right edge
      gsap.utils.toArray<HTMLElement>("[data-act]").forEach((p) => {
        gsap.fromTo(p, { rotateY: -18, y: 60, opacity: 0.3 }, {
          rotateY: 0, y: 0, opacity: 1, ease: "power2.out",
          scrollTrigger: { trigger: p, containerAnimation: tween, start: "left 95%", end: "left 55%", scrub: true },
        });
      });
      gsap.to("[data-act-progress]", { scaleX: 1, ease: "none", scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, scrub: true } });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="activities" ref={section} className="relative overflow-hidden py-24 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:py-0" aria-labelledby="act-title">
      <div className="mx-auto mb-10 flex w-full max-w-[1400px] items-end justify-between gap-6 px-5 lg:mb-12 lg:px-6">
        <div>
          <p className="kicker mb-4 flex items-center gap-3"><span className="font-mono text-ink">03</span><span className="h-px w-10 bg-line-strong" />What we do</p>
          <h2 id="act-title" className="display text-[clamp(2.6rem,6.5vw,5.8rem)]">Six ways to<br /><span className="g-gradient-text">level up.</span></h2>
        </div>
        <div className="hidden h-px w-56 overflow-hidden bg-line lg:block">
          <div data-act-progress className="g-bar h-full origin-left scale-x-0" />
        </div>
      </div>
      <div ref={track} className="flex flex-col gap-5 px-5 lg:w-max lg:flex-row lg:px-6" style={{ perspective: "1400px" }}>
        {ACTS.map((a) => (
          <article key={a.n} data-act className="group relative flex flex-col overflow-hidden rounded-[28px] border hairline bg-panel/60 lg:h-[58vh] lg:w-[min(36vw,520px)]">
            <div className="relative h-48 overflow-hidden border-b hairline lg:h-[52%]" style={{ background: `radial-gradient(circle at 50% 120%, ${a.color}22, transparent 70%)` }}>
              <Art kind={a.art} color={a.color} />
            </div>
            <div className="flex flex-1 flex-col p-6 lg:p-8">
              <span className="font-mono text-sm" style={{ color: a.color }}>{a.n}</span>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight lg:text-3xl">{a.title}</h3>
              <p className="mt-3 text-muted">{a.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
