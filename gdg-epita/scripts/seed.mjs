// Seeds the DB with data/seed-events.json through the running app's import pipeline is not possible
// without auth, so this inserts directly (idempotent: ON CONFLICT DO NOTHING on source+external_id).
import { readFileSync, mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL || "file:./data/gdg.db";
if (url.startsWith("file:")) mkdirSync("./data", { recursive: true });
const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
const { events } = JSON.parse(readFileSync("data/seed-events.json", "utf8"));
const slug = (s) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

await db.execute(`CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, slug TEXT NOT NULL, source TEXT NOT NULL, external_id TEXT, title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT 'Meetup', tags TEXT NOT NULL DEFAULT '[]', starts_at INTEGER NOT NULL, ends_at INTEGER, timezone TEXT NOT NULL DEFAULT 'Europe/Paris', venue_name TEXT, address TEXT, city TEXT, country TEXT, lat REAL, lng REAL, online INTEGER NOT NULL DEFAULT 0, cover_image TEXT, registration_url TEXT, source_url TEXT, status TEXT NOT NULL DEFAULT 'scheduled', featured INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, speaker_ids TEXT NOT NULL DEFAULT '[]', resources TEXT NOT NULL DEFAULT '[]', photos TEXT NOT NULL DEFAULT '[]', recap TEXT NOT NULL DEFAULT '', locked_fields TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`);
await db.execute(`CREATE UNIQUE INDEX IF NOT EXISTS events_source_ext_idx ON events(source, external_id)`);
await db.execute(`CREATE UNIQUE INDEX IF NOT EXISTS events_slug_idx ON events(slug)`);

let n = 0;
for (const e of events) {
  const start = Date.parse(e.start);
  const r = await db.execute({
    sql: `INSERT INTO events (id, slug, source, external_id, title, summary, description, type, tags, starts_at, ends_at, venue_name, address, city, country, lat, lng, registration_url, source_url, created_at, updated_at)
          VALUES (?, ?, 'gdg', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    args: [crypto.randomUUID(), slug(`${e.title}-${e.start.slice(0, 10)}`), e.id, e.title, e.description.slice(0, 220), e.description, e.type, JSON.stringify(e.tags), start, e.end ? Date.parse(e.end) : null, e.venue, e.address, e.city, e.country, e.lat, e.lng, e.registrationUrl, e.registrationUrl, Date.now(), Date.now()],
  });
  n += r.rowsAffected;
}
console.log(`seeded ${n} new event(s)`);
