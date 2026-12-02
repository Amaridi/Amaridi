"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { CalendarDays, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import type { PublicEvent } from "@/lib/events/types";
import { TECH } from "@/lib/site";
import { fmtTime } from "@/lib/format";
import { EventCard } from "./EventCard";

type View = "grid" | "calendar";
type Scope = "upcoming" | "past" | "all";

export function EventsExplorer({ events, initialScope = "upcoming", showScope = false }: { events: PublicEvent[]; initialScope?: Scope; showScope?: boolean }) {
  const [tag, setTag] = useState<string>("all");
  const [view, setView] = useState<View>("grid");
  const [scope, setScope] = useState<Scope>(initialScope);

  const inScope = useMemo(
    () =>
      events.filter((e) =>
        scope === "all" ? true : scope === "upcoming" ? e.state === "upcoming" || e.state === "live" : e.state === "past" || e.state === "cancelled",
      ),
    [events, scope],
  );
  const usedTags = useMemo(() => TECH.filter((t) => inScope.some((e) => e.tags.includes(t.id))), [inScope]);
  const filtered = useMemo(() => {
    const list = tag === "all" ? inScope : inScope.filter((e) => e.tags.includes(tag));
    return scope === "past" ? [...list].sort((a, b) => b.startsAt - a.startsAt) : list;
  }, [inScope, tag, scope]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <LayoutGroup id="filters">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filter by technology">
            {[{ id: "all", label: "All", color: "#e8eaed" }, ...usedTags].map((t) => (
              <button
                key={t.id}
                onClick={() => setTag(t.id)}
                aria-pressed={tag === t.id}
                className="relative h-9 shrink-0 rounded-full border hairline px-4 text-sm transition-colors hover:border-line-strong"
              >
                {tag === t.id && <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <span className={`relative flex items-center gap-2 ${tag === t.id ? "text-void" : "text-muted"}`}>
                  <span className="size-1.5 rounded-full" style={{ background: t.color }} /> {t.label}
                </span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <div className="flex items-center gap-2">
          {showScope && (
            <div className="flex rounded-full border hairline p-1 text-sm" role="group" aria-label="Time range">
              {(["upcoming", "past", "all"] as const).map((s) => (
                <button key={s} onClick={() => setScope(s)} aria-pressed={scope === s} className={`rounded-full px-3 py-1.5 capitalize transition-colors ${scope === s ? "bg-white/10 text-ink" : "text-muted hover:text-ink"}`}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="flex rounded-full border hairline p-1" role="group" aria-label="View">
            <button onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label="Grid view" className={`rounded-full p-2 ${view === "grid" ? "bg-white/10" : "text-muted"}`}><LayoutGrid size={16} /></button>
            <button onClick={() => setView("calendar")} aria-pressed={view === "calendar"} aria-label="Calendar view" className={`rounded-full p-2 ${view === "calendar" ? "bg-white/10" : "text-muted"}`}><CalendarDays size={16} /></button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {view === "grid" ? (
          <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {filtered.length === 0 ? (
              <p className="rounded-3xl border border-dashed hairline p-10 text-center text-muted">
                {scope === "upcoming" ? "No upcoming event matches this filter yet." : "Nothing here yet."}
              </p>
            ) : (
              <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filtered.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
                </AnimatePresence>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div key="cal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Calendar events={tag === "all" ? events : events.filter((e) => e.tags.includes(tag))} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ymd(ms: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(ms);
}

export function Calendar({ events }: { events: PublicEvent[] }) {
  const first = events.find((e) => e.state === "upcoming") ?? events.at(-1);
  const init = first ? new Date(first.startsAt) : new Date();
  const [cursor, setCursor] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const [selected, setSelected] = useState<string | null>(null);
  const byDay = useMemo(() => {
    const map = new Map<string, PublicEvent[]>();
    for (const e of events) map.set(ymd(e.startsAt), [...(map.get(ymd(e.startsAt)) ?? []), e]);
    return map;
  }, [events]);

  const firstDay = new Date(cursor.y, cursor.m, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => i - offset + 1);
  const today = ymd(Date.now());
  const move = (d: number) => setCursor(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));
  const list = selected ? byDay.get(selected) ?? [] : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="rounded-3xl border hairline bg-panel/50 p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-2xl font-semibold tracking-tight">{firstDay.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          <div className="flex gap-2">
            <button onClick={() => move(-1)} aria-label="Previous month" className="rounded-full border hairline p-2 hover:border-line-strong"><ChevronLeft size={16} /></button>
            <button onClick={() => move(1)} aria-label="Next month" className="rounded-full border hairline p-2 hover:border-line-strong"><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="kicker pb-2 !text-[0.6rem]">{d}</span>)}
          {cells.map((n, i) => {
            if (n < 1 || n > days) return <span key={i} />;
            const key = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
            const evs = byDay.get(key) ?? [];
            return (
              <button
                key={i}
                disabled={!evs.length}
                onClick={() => setSelected(key)}
                aria-label={`${n}${evs.length ? `, ${evs.length} event(s)` : ""}`}
                className={`relative aspect-square rounded-xl text-sm transition-colors ${evs.length ? "bg-white/[0.04] hover:bg-white/10" : "text-dim"} ${selected === key ? "!bg-g-blue/25 ring-1 ring-g-blue" : ""} ${key === today ? "font-bold text-ink" : ""}`}
              >
                {n}
                {evs.length > 0 && (
                  <span className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 gap-0.5">
                    {evs.slice(0, 3).map((e) => <span key={e.id} className={`size-1 rounded-full ${e.state === "past" ? "bg-dim" : "bg-g-blue"}`} />)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="rounded-3xl border hairline p-6">
        <p className="kicker mb-4">{selected ? new Date(selected).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "Select a highlighted day"}</p>
        <AnimatePresence mode="popLayout">
          {list.map((e) => (
            <motion.div key={e.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Link href={`/events/${e.slug}`} className="mb-3 block rounded-2xl border hairline p-4 hover:border-line-strong">
                <p className="font-mono text-xs text-muted">{fmtTime(e.startsAt)} · {e.type}</p>
                <p className="mt-1 font-medium">{e.title}</p>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
        {!selected && <p className="text-sm text-muted">Days with events are highlighted. {events.length === 0 && "No events published yet."}</p>}
      </div>
    </div>
  );
}
