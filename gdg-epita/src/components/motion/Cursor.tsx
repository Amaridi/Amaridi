"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Two-layer cursor: a precise dot + a lagging ring that morphs over interactive
 * elements. Elements can set data-cursor="label" to show a contextual label.
 * Desktop + fine pointer only; never mounted for touch or reduced motion.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine) and (hover: hover)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");

    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, scale = 1, target = 1;
    let frame = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("a, button, [data-cursor], input, textarea, select, label");
      const lbl = el?.dataset.cursor ?? "";
      setLabel((prev) => (prev === lbl ? prev : lbl));
      target = el ? (lbl ? 3.2 : 1.9) : 1;
      if (el?.matches("input, textarea, select")) target = 0.4;
    };
    const down = () => (target *= 0.75);
    const up = () => (target /= 0.75);
    const leave = () => ring.current && (ring.current.style.opacity = "0");
    const enter = () => ring.current && (ring.current.style.opacity = "1");
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; scale += (target - scale) * 0.16;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    document.addEventListener("mouseleave", leave);
    document.addEventListener("mouseenter", enter);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      document.removeEventListener("mouseleave", leave);
      document.removeEventListener("mouseenter", enter);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  if (!enabled) return null;
  return (
    <>
      <div ref={ring} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100] flex size-9 items-center justify-center rounded-full border border-white/50 mix-blend-difference transition-opacity duration-300">
        <span className="font-mono text-[3.5px] uppercase tracking-[0.15em] text-white">{label}</span>
      </div>
      <div ref={dot} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100] size-1.5 rounded-full bg-white mix-blend-difference" />
    </>
  );
}
