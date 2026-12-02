"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * First-visit intro (once per session): a boot counter, then four Google-colored
 * curtains sweep away. Emits "gdg:ready" so the hero choreography starts in sync.
 */
export function Loader() {
  const [show, setShow] = useState<boolean | null>(null);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem("gdg:intro") === "1"; } catch {}
    if (seen || reduce) {
      setShow(false);
      window.dispatchEvent(new Event("gdg:ready"));
      (window as unknown as { __gdgReady: boolean }).__gdgReady = true;
      return;
    }
    setShow(true);
    try { sessionStorage.setItem("gdg:intro", "1"); } catch {}
    const start = performance.now();
    let f = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1100);
      setPct(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) f = requestAnimationFrame(tick);
      else setTimeout(() => setShow(false), 150);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, []);

  return (
    <AnimatePresence
      onExitComplete={() => {
        (window as unknown as { __gdgReady: boolean }).__gdgReady = true;
        window.dispatchEvent(new Event("gdg:ready"));
      }}
    >
      {show && (
        <motion.div key="loader" className="fixed inset-0 z-[150] flex" aria-hidden exit={{ opacity: 1 }} transition={{ duration: 0.9 }}>
          {["#4285F4", "#EA4335", "#FBBC04", "#34A853"].map((c, i) => (
            <motion.div
              key={c}
              className="relative h-full flex-1 bg-void"
              exit={{ y: i % 2 ? "100%" : "-100%" }}
              transition={{ duration: 0.8, delay: i * 0.06, ease: [0.85, 0, 0.15, 1] }}
            >
              <motion.div className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: c, transformOrigin: "left" }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, Math.max(0, pct / 25 - i)) }} />
            </motion.div>
          ))}
          <motion.div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3" exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }}>
            <span className="font-mono text-xs tracking-[0.3em] text-muted">INITIALIZING GDG://EPITA</span>
            <span className="font-mono text-6xl tabular-nums">{String(pct).padStart(3, "0")}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Resolves when the intro is done (immediately on later navigations). */
export function onReady(cb: () => void) {
  if ((window as unknown as { __gdgReady?: boolean }).__gdgReady) {
    cb();
    return () => {};
  }
  window.addEventListener("gdg:ready", cb, { once: true });
  return () => window.removeEventListener("gdg:ready", cb);
}
