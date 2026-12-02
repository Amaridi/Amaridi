"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { PublicEvent } from "@/lib/events/types";
import { fmtDate } from "@/lib/format";

/** Positions are hand-placed (in a 100×60 field) to read as a constellation. */
const NODES = [
  { id: "gemini", label: "Gemini", tag: "ai", x: 50, y: 28, r: 4.4, color: "#4285F4", about: "Google's multimodal AI models and APIs — agents, RAG, multimodal apps." },
  { id: "tensorflow", label: "TensorFlow", tag: "ai", x: 30, y: 14, r: 2.8, color: "#FF6F00", about: "Open-source machine-learning framework, from research to production." },
  { id: "vertex", label: "Vertex AI", tag: "ai", x: 70, y: 12, r: 2.6, color: "#4285F4", about: "Google Cloud's platform to build, deploy and scale ML and generative AI." },
  { id: "cloud", label: "Google Cloud", tag: "cloud", x: 82, y: 30, r: 3.6, color: "#34A853", about: "Compute, data and serverless infrastructure — Cloud Run, GKE, BigQuery." },
  { id: "firebase", label: "Firebase", tag: "firebase", x: 66, y: 46, r: 3.2, color: "#FFA000", about: "Backend-as-a-service: auth, databases, hosting, functions." },
  { id: "flutter", label: "Flutter", tag: "mobile", x: 40, y: 47, r: 3.2, color: "#02569B", about: "One codebase for mobile, web and desktop apps." },
  { id: "android", label: "Android", tag: "android", x: 18, y: 36, r: 3.4, color: "#3DDC84", about: "The world's most-used mobile OS — Jetpack Compose and modern Android." },
  { id: "kotlin", label: "Kotlin", tag: "android", x: 8, y: 20, r: 2.2, color: "#7F52FF", about: "Modern, concise language for Android and the JVM." },
  { id: "web", label: "Web", tag: "web", x: 88, y: 50, r: 2.8, color: "#FBBC04", about: "Chrome, web platform APIs, performance and modern frameworks." },
  { id: "chrome", label: "Chrome", tag: "web", x: 94, y: 16, r: 2.2, color: "#EA4335", about: "DevTools, built-in AI and the open web platform." },
] as const;

const EDGES: [string, string][] = [
  ["gemini", "tensorflow"], ["gemini", "vertex"], ["vertex", "cloud"], ["gemini", "firebase"], ["firebase", "flutter"],
  ["flutter", "android"], ["android", "kotlin"], ["cloud", "firebase"], ["web", "firebase"], ["web", "chrome"],
  ["gemini", "flutter"], ["tensorflow", "kotlin"], ["chrome", "cloud"], ["web", "cloud"],
];

export function Constellation({ events }: { events: PublicEvent[] }) {
  const [active, setActive] = useState<string>("gemini");
  const [hover, setHover] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const node = NODES.find((n) => n.id === active)!;
  const related = useMemo(() => events.filter((e) => e.tags.includes(node.tag)).sort((a, b) => b.startsAt - a.startsAt), [events, node]);
  const lit = hover ?? active;
  const isLinked = (a: string, b: string) => a === lit || b === lit;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] border hairline bg-[radial-gradient(ellipse_at_center,#0c1220,#050607_75%)] sm:aspect-[5/3]">
        <svg viewBox="0 0 100 60" className="absolute inset-0 size-full" role="group" aria-label="Technology constellation">
          {EDGES.map(([a, b], i) => {
            const A = NODES.find((n) => n.id === a)!, B = NODES.find((n) => n.id === b)!;
            return (
              <motion.line
                key={i}
                x1={A.x} y1={A.y} x2={B.x} y2={B.y}
                stroke={isLinked(a, b) ? "#eef0f3" : "#ffffff"}
                strokeWidth={isLinked(a, b) ? 0.22 : 0.12}
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: isLinked(a, b) ? 0.7 : 0.15 }}
                animate={{ opacity: isLinked(a, b) ? 0.7 : 0.15 }}
                viewport={{ once: true }}
                transition={{ duration: 1.4, delay: i * 0.06 }}
              />
            );
          })}
          {NODES.map((n, i) => (
            <g
              key={n.id}
              role="button"
              tabIndex={0}
              aria-pressed={active === n.id}
              aria-label={`${n.label}: show related events`}
              onClick={() => setActive(n.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setActive(n.id))}
              onPointerEnter={() => setHover(n.id)}
              onPointerLeave={() => setHover(null)}
              className="cursor-pointer outline-none"
              data-cursor="explore"
            >
              <motion.g
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.3 + i * 0.07 }}
                style={{ transformOrigin: `${n.x}px ${n.y}px` }}
              >
                <circle cx={n.x} cy={n.y} r={n.r * 1.5} fill={n.color} opacity={lit === n.id ? 0.22 : 0.06} style={{ transition: "opacity .4s" }} />
                <circle cx={n.x} cy={n.y} r={n.r * 0.55} fill={n.color} stroke="#fff" strokeWidth={active === n.id ? 0.35 : 0} />
                <text x={n.x} y={n.y + n.r + 1.6} textAnchor="middle" fontSize={1.45} fill={lit === n.id ? "#eef0f3" : "#9aa0a6"} style={{ fontFamily: "var(--font-mono)", letterSpacing: ".05em" }}>
                  {n.label}
                </text>
              </motion.g>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div key={node.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <p className="kicker mb-3 flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: node.color }} /> Node selected</p>
            <h3 className="display text-5xl">{node.label}</h3>
            <p className="mt-4 text-muted">{node.about}</p>
            <p className="kicker mb-3 mt-8">Related events · {related.length}</p>
            {related.length ? (
              <ul className="space-y-2">
                {related.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.slug}`} className="block rounded-2xl border hairline p-4 transition-colors hover:border-line-strong">
                      <span className="font-mono text-[0.65rem] text-muted">{fmtDate(e.startsAt)} · {e.state === "past" ? "completed" : e.state}</span>
                      <span className="mt-1 block font-medium leading-snug">{e.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed hairline p-4 text-sm text-muted">No {node.label} session published yet. Want one? Tell the organizers — or propose to lead it.</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
