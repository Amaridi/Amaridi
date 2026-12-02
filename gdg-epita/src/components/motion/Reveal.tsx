"use client";
import { motion, useReducedMotion, type Transition } from "motion/react";
import type { ReactNode } from "react";

type From = "left" | "right" | "bottom" | "top" | "bottom-left" | "bottom-right";

const OFFSETS: Record<From, { x: number; y: number; r: number }> = {
  left: { x: -120, y: 60, r: -4 },
  right: { x: 120, y: 60, r: 4 },
  bottom: { x: 0, y: 90, r: 0 },
  top: { x: 0, y: -70, r: 0 },
  "bottom-left": { x: -90, y: 110, r: -6 },
  "bottom-right": { x: 90, y: 110, r: 6 },
};

/**
 * Curved-path reveal: X and Y are animated with different easings, so the
 * element travels on an arc rather than a straight line (cheap bezier path,
 * GPU transforms only).
 */
export function Reveal({
  children, from = "bottom", delay = 0, className, as = "div", amount = 0.25,
}: { children: ReactNode; from?: From; delay?: number; className?: string; as?: "div" | "li" | "article" | "section"; amount?: number }) {
  const reduce = useReducedMotion();
  const o = OFFSETS[from];
  const Tag = motion[as];
  const t = (ease: Transition["ease"], d = 1.1): Transition => ({ duration: d, delay, ease });
  if (reduce)
    return (
      <Tag className={className} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount }} transition={{ duration: 0.4 }}>
        {children}
      </Tag>
    );
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, x: o.x, y: o.y, rotate: o.r, scale: 0.96, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount }}
      transition={{
        x: t([0.16, 1, 0.3, 1]),
        y: t([0.65, 0, 0.35, 1], 1.2),
        rotate: t([0.16, 1, 0.3, 1], 1.3),
        scale: t([0.16, 1, 0.3, 1]),
        opacity: t("linear", 0.5),
        filter: t("easeOut", 0.7),
      }}
    >
      {children}
    </Tag>
  );
}
