"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

const ITEMS = ["Gemini", "Android", "Flutter", "Firebase", "Google Cloud", "TensorFlow", "Kotlin", "Chrome", "Angular", "Vertex AI", "Web", "Gemma"];

/** Infinite band whose speed and skew react to scroll velocity. */
export function TechMarquee() {
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    let x = 0, lastY = scrollY, v = 0, f = 0, dir = 1;
    const loop = () => {
      const dy = scrollY - lastY;
      lastY = scrollY;
      v += (dy * 0.25 - v) * 0.1;
      if (Math.abs(dy) > 0.5) dir = dy > 0 ? 1 : -1;
      x -= (0.6 + Math.abs(v)) * dir;
      const w = (track.current?.scrollWidth ?? 2) / 2;
      if (x <= -w) x += w;
      if (x > 0) x -= w;
      if (track.current) track.current.style.transform = `translate3d(${x}px,0,0) skewX(${Math.max(-12, Math.min(12, -v * 0.6))}deg)`;
      f = requestAnimationFrame(loop);
    };
    f = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(f);
  }, [reduce]);
  const row = ITEMS.map((t, i) => (
    <span key={i} className="flex items-center gap-10 px-5">
      <span className="text-[clamp(2.2rem,6vw,5rem)] font-medium tracking-[-0.04em] text-ink/90">{t}</span>
      <span className="size-3 rotate-45 rounded-[3px]" style={{ background: ["#4285F4", "#EA4335", "#FBBC04", "#34A853"][i % 4] }} />
    </span>
  ));
  return (
    <div className="relative overflow-hidden border-y hairline py-8" aria-label="Technologies we work with: Gemini, Android, Flutter, Firebase, Google Cloud, TensorFlow, Kotlin, Chrome, Angular, Vertex AI, Web, Gemma">
      <div ref={track} className="flex w-max will-change-transform" aria-hidden>{row}{row}</div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-void" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-void" />
    </div>
  );
}
