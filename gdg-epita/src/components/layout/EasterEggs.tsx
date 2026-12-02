"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** Small developer delights: console banner, Konami "debug mode", typing secret words. */
export function EasterEggs() {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    console.log(
      "%c< >%c GDG on Campus EPITA\n%cYou opened the devtools. You're one of us.\nWant to help build this site? → https://github.com/GDG-EPITA",
      "color:#4285F4;font-size:20px;font-weight:bold", "color:#eee;font-size:16px;font-weight:bold", "color:#9aa0a6",
    );
    let seq: string[] = [];
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      seq = [...seq, e.key].slice(-KONAMI.length);
      if (seq.join() === KONAMI.join()) {
        const on = document.documentElement.toggleAttribute("data-debug");
        setToast(on ? "debug mode: on — layout grid revealed" : "debug mode: off");
      }
      typed = (typed + e.key.toLowerCase()).slice(-12);
      if (typed.endsWith("gemini")) setToast("✦ Gemini says: ship it.");
      if (typed.endsWith("sudo")) setToast("Permission denied. Nice try though.");
      if (typed.endsWith("hello")) setToast("hello, world 👋");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <>
      <style>{`html[data-debug] body{background-image:linear-gradient(to right,rgba(66,133,244,.12) 1px,transparent 1px);background-size:calc(100%/12) 100%}html[data-debug] *{outline:1px dashed rgba(52,168,83,.18)}`}</style>
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="glass fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 rounded-full px-5 py-3 font-mono text-sm"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
