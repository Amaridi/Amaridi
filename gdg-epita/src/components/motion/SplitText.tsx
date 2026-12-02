"use client";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { Fragment } from "react";

/**
 * Word-by-word masked rise with blur. The viewport trigger lives on the parent
 * (children are clipped by their mask, so they can't be observed themselves);
 * the reveal propagates through variants. Screen readers get the plain sentence.
 */
export function SplitText({
  text, className, delay = 0, stagger = 0.06, as = "h2", once = true,
}: { text: string; className?: string; delay?: number; stagger?: number; as?: "h1" | "h2" | "h3" | "p"; once?: boolean }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  const lines = text.split("\n");
  const word: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.4 } } }
    : {
        hidden: { y: "105%", rotate: 6, opacity: 0, filter: "blur(6px)" },
        show: (i: number) => ({ y: "0%", rotate: 0, opacity: 1, filter: "blur(0px)", transition: { duration: 1, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] } }),
      };
  let i = 0;
  return (
    <Tag className={className} aria-label={text.replace(/\n/g, " ")} initial="hidden" whileInView="show" viewport={{ once, amount: 0.2 }}>
      {lines.map((line, li) => {
        const words = line.split(" ");
        return (
          <span key={li} aria-hidden className="block">
            {words.map((w, wi) => {
              const idx = i++;
              return (
                <Fragment key={wi}>
                  <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                    <motion.span className="inline-block will-change-transform" variants={word} custom={idx}>
                      {w}
                    </motion.span>
                  </span>
                  {wi < words.length - 1 ? " " : null}
                </Fragment>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
