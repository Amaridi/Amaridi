import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import type { EventRow } from "@/lib/db/schema";
import type { EventStatus, PublicEvent } from "./types";

const DEFAULT_DURATION = 2 * 3_600_000;

export function stateOf(e: Pick<EventRow, "startsAt" | "endsAt" | "status">, now = Date.now()): EventStatus {
  if (e.status === "cancelled") return "cancelled";
  const end = e.endsAt ?? e.startsAt + DEFAULT_DURATION;
  if (now < e.startsAt) return "upcoming";
  if (now <= end) return "live";
  return "past";
}

export function toPublic(e: EventRow): PublicEvent {
  const { lockedFields: _l, hidden: _h, createdAt: _c, updatedAt: _u, ...rest } = e;
  return { ...rest, state: stateOf(e) };
}

export async function listEvents(): Promise<PublicEvent[]> {
  const db = await getDb();
  const rows = await db.select().from(schema.events).where(eq(schema.events.hidden, false)).orderBy(asc(schema.events.startsAt));
  return rows.map(toPublic);
}

export async function getEvent(slug: string): Promise<PublicEvent | null> {
  const db = await getDb();
  const [row] = await db.select().from(schema.events).where(eq(schema.events.slug, slug)).limit(1);
  return row && !row.hidden ? toPublic(row) : null;
}

export function splitEvents(events: PublicEvent[]) {
  const upcoming = events.filter((e) => e.state === "upcoming" || e.state === "live");
  const past = events.filter((e) => e.state === "past").reverse();
  const featured = upcoming.find((e) => e.featured) ?? upcoming[0] ?? null;
  return { upcoming, past, featured };
}

export function relatedEvents(all: PublicEvent[], ev: PublicEvent, n = 3) {
  return all
    .filter((e) => e.id !== ev.id && e.state !== "cancelled")
    .map((e) => ({ e, score: e.tags.filter((t) => ev.tags.includes(t)).length * 3 + (e.type === ev.type ? 2 : 0) + (e.state === "upcoming" ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || b.e.startsAt - a.e.startsAt)
    .slice(0, n)
    .map((x) => x.e);
}
