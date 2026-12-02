import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db/client";
import { site } from "@/lib/site";

export const SocialSchema = z.object({ kind: z.string(), label: z.string(), url: z.string().url() });
export const StatSchema = z.object({ label: z.string().min(1), value: z.string().min(1), source: z.string().default("") });

export const SettingsSchema = z.object({
  announcement: z.string().default(""),
  heroHeadline: z.string().default(""),
  heroStatement: z.string().default(""),
  joinUrl: z.string().url(),
  contactEmail: z.string().email().or(z.literal("")).default(""),
  socials: z.array(SocialSchema).default([]),
  /** Only figures confirmed by organizers. Empty = the stats strip is replaced by live data counts. */
  stats: z.array(StatSchema).default([]),
});
export type Settings = z.infer<typeof SettingsSchema>;

/** Defaults contain only verified public facts. */
export const DEFAULT_SETTINGS: Settings = {
  announcement: "",
  heroHeadline: "",
  heroStatement: "",
  joinUrl: site.chapterUrl,
  contactEmail: "",
  socials: [
    { kind: "gdg", label: "GDG Community", url: site.chapterUrl },
    { kind: "github", label: "GitHub", url: "https://github.com/GDG-EPITA" },
  ],
  stats: [],
};

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "site")).limit(1);
  const parsed = SettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...(row?.value as object | undefined) });
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings) {
  const db = await getDb();
  const value = SettingsSchema.parse(s);
  await db
    .insert(schema.settings)
    .values({ key: "site", value, updatedAt: Date.now() })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: Date.now() } });
}

export async function listSpeakers() {
  const db = await getDb();
  return db.select().from(schema.speakers).orderBy(asc(schema.speakers.order), asc(schema.speakers.name));
}

export async function listProjects() {
  const db = await getDb();
  return db.select().from(schema.projects).orderBy(desc(schema.projects.featured), asc(schema.projects.order));
}
