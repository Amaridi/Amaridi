"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { CONSENT_TEXT } from "@/lib/consent";


export function Newsletter() {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), consent: fd.get("consent") === "on", website: fd.get("website") }),
      });
      const data = await res.json();
      setMsg(data.message);
      setState(res.ok ? "done" : "error");
    } catch {
      setMsg("Network error — please retry.");
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-lg" noValidate={false}>
      <AnimatePresence mode="wait">
        {state === "done" ? (
          <motion.p key="ok" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-2xl border border-g-green/40 bg-g-green/10 p-4 text-sm" role="status">
            <Check size={18} className="text-g-green" /> {msg}
          </motion.p>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }}>
            <label htmlFor="nl-email" className="kicker mb-3 block">Newsletter</label>
            <div className="flex rounded-full border border-line-strong bg-white/[0.03] p-1.5 focus-within:border-g-blue">
              <input id="nl-email" name="email" type="email" required autoComplete="email" placeholder="you@epita.fr" className="min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-dim" />
              <button disabled={state === "loading"} className="btn btn-primary !h-11 !px-5" data-cursor="send">
                {state === "loading" ? <Loader2 className="animate-spin" size={16} /> : <>Subscribe <ArrowRight size={16} /></>}
              </button>
            </div>
            {/* honeypot */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <label className="mt-3 flex items-start gap-3 text-xs leading-relaxed text-muted">
              <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[#4285F4]" />
              <span>{CONSENT_TEXT}</span>
            </label>
            {state === "error" && <p className="mt-2 text-sm text-g-red" role="alert">{msg}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
