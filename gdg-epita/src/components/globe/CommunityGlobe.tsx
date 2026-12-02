"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, X } from "lucide-react";
import type { PublicEvent } from "@/lib/events/types";
import { fmtDate } from "@/lib/format";
import { buildVenues, type Venue } from "@/lib/events/venues";
import type { GlobePoint } from "./GlobeScene";
import { FlatMap } from "./FlatMap";

const GlobeScene = dynamic(() => import("./GlobeScene"), { ssr: false });

function webglOk() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
    return !!gl && !weak;
  } catch {
    return false;
  }
}

export function CommunityGlobe({ events }: { events: PublicEvent[] }) {
  const venues = useMemo(() => buildVenues(events), [events]);
  const hub = venues[0];
  const arcs = useMemo(
    () => venues.slice(1).filter((v) => Math.hypot(v.lat - hub.lat, v.lng - hub.lng) > 0.02).map((v) => [hub, v] as [GlobePoint, GlobePoint]),
    [venues, hub],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  const wrap = useRef<HTMLDivElement>(null);
  const initial = useMemo(() => ({ lat: hub.lat, lng: hub.lng }), [hub]);
  const onSelect = useCallback((id: string | null) => setSelected(id), []);

  // Lazy: decide and mount only when the section approaches the viewport.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setMode(webglOk() ? "3d" : "2d");
        io.disconnect();
      }
    }, { rootMargin: "300px" });
    io.observe(wrap.current!);
    return () => io.disconnect();
  }, []);

  const sel = venues.find((v) => v.id === selected);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div ref={wrap} className="relative aspect-square overflow-hidden rounded-[28px] border hairline bg-[radial-gradient(circle_at_50%_45%,#0d1524,#050607_70%)] sm:aspect-[4/3] lg:aspect-auto lg:min-h-[620px]">
        {mode === "3d" && <GlobeScene points={venues} arcs={arcs} focus={selected} onSelect={onSelect} initial={initial} />}
        {mode === "2d" && <FlatMap venues={venues} selected={selected} onSelect={onSelect} />}
        <div className="pointer-events-none absolute left-5 top-5 flex flex-wrap gap-3 font-mono text-[0.65rem] text-muted">
          {([["#fff", "Campus hub"], ["#4285F4", "Upcoming"], ["#FBBC04", "Past"]] as const).map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: c }} />{l}</span>
          ))}
        </div>
        <p className="pointer-events-none absolute bottom-5 left-5 font-mono text-[0.65rem] text-dim">{mode === "3d" ? "drag to rotate · click a beacon" : "tap a location"}</p>
        <AnimatePresence>
          {sel && (
            <motion.div
              key={sel.id}
              className="glass absolute bottom-4 right-4 left-4 rounded-2xl p-5 sm:left-auto sm:w-[320px]"
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <button onClick={() => setSelected(null)} aria-label="Close" className="absolute right-3 top-3 rounded-full p-1 text-muted hover:text-ink"><X size={16} /></button>
              <p className="kicker mb-1">{sel.lat.toFixed(4)}°N · {sel.lng.toFixed(4)}°E</p>
              <p className="pr-6 text-lg font-semibold">{sel.name}</p>
              <ul className="mt-3 space-y-2">
                {sel.events.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.slug}`} className="block rounded-xl border hairline p-3 text-sm hover:border-line-strong">
                      <span className="font-mono text-[0.65rem] text-muted">{fmtDate(e.startsAt)}</span>
                      <span className="block font-medium leading-snug">{e.title}</span>
                    </Link>
                  </li>
                ))}
                {sel.events.length === 0 && <li className="text-sm text-muted">Our home base. Events published with this venue will appear here.</li>}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col gap-3">
        <p className="kicker">Locations · {venues.length}</p>
        <ul className="flex flex-col gap-2" aria-label="Event locations">
          {venues.map((v) => (
            <li key={v.id}>
              <button
                onClick={() => setSelected(v.id === selected ? null : v.id)}
                aria-pressed={v.id === selected}
                className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${v.id === selected ? "border-g-blue/60 bg-g-blue/10" : "hairline hover:border-line-strong"}`}
              >
                <MapPin size={16} className={v.state === "hub" ? "text-ink" : v.state === "past" ? "text-g-yellow" : "text-g-blue"} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{v.name}</span>
                  <span className="font-mono text-[0.65rem] text-muted">{v.events.length} event{v.events.length === 1 ? "" : "s"} recorded</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-dim">
          Every beacon is a real venue from our published events. Arcs connect our campus to venues elsewhere.
        </p>
      </div>
    </div>
  );
}
