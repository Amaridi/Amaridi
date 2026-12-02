import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import * as schema from "./schema";

/**
 * Bootstrap DDL. Idempotent, so a fresh clone works with zero setup
 * (`npm run dev` creates ./data/gdg.db). drizzle-kit stays available
 * for real migrations: `npm run db:push`.
 */
const DDL = [
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL, source TEXT NOT NULL, external_id TEXT,
    title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'Meetup', tags TEXT NOT NULL DEFAULT '[]',
    starts_at INTEGER NOT NULL, ends_at INTEGER, timezone TEXT NOT NULL DEFAULT 'Europe/Paris',
    venue_name TEXT, address TEXT, city TEXT, country TEXT, lat REAL, lng REAL,
    online INTEGER NOT NULL DEFAULT 0, cover_image TEXT, registration_url TEXT, source_url TEXT,
    status TEXT NOT NULL DEFAULT 'scheduled', featured INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0, speaker_ids TEXT NOT NULL DEFAULT '[]',
    resources TEXT NOT NULL DEFAULT '[]', photos TEXT NOT NULL DEFAULT '[]',
    recap TEXT NOT NULL DEFAULT '', locked_fields TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS events_slug_idx ON events(slug)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS events_source_ext_idx ON events(source, external_id)`,
  `CREATE INDEX IF NOT EXISTS events_starts_idx ON events(starts_at)`,
  `CREATE TABLE IF NOT EXISTS speakers (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '', photo TEXT, expertise TEXT NOT NULL DEFAULT '[]',
    links TEXT NOT NULL DEFAULT '[]', sort_order INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    technologies TEXT NOT NULL DEFAULT '[]', repo_url TEXT, demo_url TEXT, image TEXT,
    contributors TEXT NOT NULL DEFAULT '[]', featured INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS subscribers (
    id TEXT PRIMARY KEY, email TEXT NOT NULL, consent_text TEXT NOT NULL, consent_at INTEGER NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 0, token TEXT NOT NULL, unsubscribed_at INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email_idx ON subscribers(email)`,
  `CREATE TABLE IF NOT EXISTS sync_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, provider TEXT NOT NULL, ok INTEGER NOT NULL,
    created INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL DEFAULT 0, skipped INTEGER NOT NULL DEFAULT 0,
    message TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`,
];

type DB = ReturnType<typeof drizzle<typeof schema>>;
const g = globalThis as unknown as { __gdgDb?: { client: Client; db: DB; ready: Promise<void> } };

function init() {
  const url = process.env.DATABASE_URL || "file:./data/gdg.db";
  if (url.startsWith("file:")) mkdirSync("./data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  const db = drizzle(client, { schema });
  const ready = (async () => {
    for (const stmt of DDL) await client.execute(stmt);
  })();
  return { client, db, ready };
}

export async function getDb(): Promise<DB> {
  g.__gdgDb ??= init();
  await g.__gdgDb.ready;
  return g.__gdgDb.db;
}

export { schema };
