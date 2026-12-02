import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import type { NewEventRow } from "@/lib/db/schema";
import { knownVenue, normalizeUrl, slugify } from "./normalize";
import { remoteProviders } from "./providers";
import type { ImportedEvent } from "./types";

export type SyncResult = { provider: string; ok: boolean; created: number; updated: number; skipped: number; message: string };

const DAY = 86_400_000;
const sameDayTitle = (a: { title: string; startsAt: number }, b: { title: string; startsAt: number }) =>
  slugify(a.title) === slugify(b.title) && Math.abs(a.startsAt - b.startsAt) < DAY;

/**
 * Upserts events from one source. Dedup strategy, in order:
 *  1. same (source, externalId)
 *  2. same canonical registration/source URL, whatever the source
 *  3. same title on the same day
 * Fields an organizer edited by hand (lockedFields) are never overwritten.
 */
export async function upsertEvents(source: NewEventRow["source"], incoming: ImportedEvent[]): Promise<Omit<SyncResult, "provider" | "ok" | "message">> {
  const db = await getDb();
  const existing = await db.select().from(schema.events);
  const slugs = new Set(existing.map((e) => e.slug));
  let created = 0, updated = 0, skipped = 0;
  const seen = new Set<string>();

  for (const raw of incoming) {
    if (seen.has(raw.externalId)) { skipped++; continue; }
    seen.add(raw.externalId);
    const ev = { ...raw, ...knownVenue(raw) };
    const url = normalizeUrl(ev.registrationUrl) ?? normalizeUrl(ev.sourceUrl);
    const match =
      existing.find((e) => e.source === source && e.externalId === ev.externalId) ??
      (url ? existing.find((e) => [normalizeUrl(e.registrationUrl), normalizeUrl(e.sourceUrl)].includes(url)) : undefined) ??
      existing.find((e) => sameDayTitle(e, ev));

    const fields = {
      title: ev.title,
      summary: ev.summary ?? "",
      description: ev.description ?? "",
      type: ev.type ?? "Meetup",
      tags: ev.tags ?? [],
      startsAt: ev.startsAt,
      endsAt: ev.endsAt ?? null,
      venueName: ev.venueName ?? null,
      address: ev.address ?? null,
      city: ev.city ?? null,
      country: ev.country ?? null,
      lat: ev.lat ?? null,
      lng: ev.lng ?? null,
      online: ev.online ?? false,
      coverImage: ev.coverImage ?? null,
      registrationUrl: ev.registrationUrl ?? null,
      sourceUrl: ev.sourceUrl ?? null,
      status: ev.status ?? "scheduled",
    } satisfies Partial<NewEventRow>;

    if (match) {
      const patch: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(fields)) {
        if (match.lockedFields.includes(k)) continue;
        // never erase existing data with an empty value from a poorer source
        if ((v === null || v === "" || (Array.isArray(v) && !v.length)) && (match as Record<string, unknown>)[k]) continue;
        if (JSON.stringify((match as Record<string, unknown>)[k]) !== JSON.stringify(v)) patch[k] = v;
      }
      if (Object.keys(patch).length) {
        await db.update(schema.events).set({ ...patch, updatedAt: Date.now() }).where(eq(schema.events.id, match.id));
        Object.assign(match, patch);
        updated++;
      } else skipped++;
      continue;
    }

    let slug = slugify(`${ev.title}-${new Date(ev.startsAt).toISOString().slice(0, 10)}`) || crypto.randomUUID().slice(0, 8);
    while (slugs.has(slug)) slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
    slugs.add(slug);
    const row: NewEventRow = {
      id: crypto.randomUUID(), slug, source, externalId: ev.externalId, ...fields,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    await db.insert(schema.events).values(row);
    existing.push(row as typeof existing[number]);
    created++;
  }
  return { created, updated, skipped };
}

export async function logSync(r: SyncResult) {
  const db = await getDb();
  await db.insert(schema.syncLog).values({ ...r, message: r.message.slice(0, 500), at: Date.now() });
}

/** Runs every configured remote provider. A failing provider never breaks the others nor erases data. */
export async function runSync(): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const p of remoteProviders()) {
    try {
      const items = await p.fetch();
      const counts = await upsertEvents(p.id, items);
      results.push({ provider: p.label, ok: true, ...counts, message: `${items.length} event(s) read` });
    } catch (err) {
      results.push({ provider: p.label, ok: false, created: 0, updated: 0, skipped: 0, message: err instanceof Error ? err.message : String(err) });
    }
  }
  for (const r of results) await logSync(r);
  return results;
}

export async function recentSyncs(limit = 10) {
  const db = await getDb();
  return db.select().from(schema.syncLog).orderBy(desc(schema.syncLog.at)).limit(limit);
}
