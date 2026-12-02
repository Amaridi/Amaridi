"use client";
import { motion } from "motion/react";

/** Route transition: a four-color sweep reveals each new page. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[90] flex flex-col" aria-hidden>
        {["#4285F4", "#EA4335", "#FBBC04", "#34A853"].map((c, i) => (
          <motion.div key={c} className="flex-1 origin-right" style={{ background: c }} initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: 0.7, delay: i * 0.05, ease: [0.85, 0, 0.15, 1] }} />
        ))}
      </div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}>
        {children}
      </motion.div>
    </>
  );
}
