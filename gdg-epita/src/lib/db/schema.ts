import { sqliteTable, text, integer, real, uniqueIndex, index } from "drizzle-orm/sqlite-core";

const json = <T>(name: string) => text(name, { mode: "json" }).$type<T>();

export const events = sqliteTable(
  "events",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    source: text("source", { enum: ["manual", "gdg", "ics", "json", "csv"] }).notNull(),
    externalId: text("external_id"),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    description: text("description").notNull().default(""),
    type: text("type").notNull().default("Meetup"),
    tags: json<string[]>("tags").notNull().default([]),
    startsAt: integer("starts_at").notNull(),
    endsAt: integer("ends_at"),
    timezone: text("timezone").notNull().default("Europe/Paris"),
    venueName: text("venue_name"),
    address: text("address"),
    city: text("city"),
    country: text("country"),
    lat: real("lat"),
    lng: real("lng"),
    online: integer("online", { mode: "boolean" }).notNull().default(false),
    coverImage: text("cover_image"),
    registrationUrl: text("registration_url"),
    sourceUrl: text("source_url"),
    status: text("status", { enum: ["scheduled", "cancelled"] }).notNull().default("scheduled"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
    speakerIds: json<string[]>("speaker_ids").notNull().default([]),
    resources: json<{ label: string; url: string }[]>("resources").notNull().default([]),
    photos: json<string[]>("photos").notNull().default([]),
    recap: text("recap").notNull().default(""),
    /** Fields edited by an organizer: the sync never overwrites them. */
    lockedFields: json<string[]>("locked_fields").notNull().default([]),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("events_slug_idx").on(t.slug),
    uniqueIndex("events_source_ext_idx").on(t.source, t.externalId),
    index("events_starts_idx").on(t.startsAt),
  ],
);

export const speakers = sqliteTable("speakers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull().default(""),
  company: text("company").notNull().default(""),
  bio: text("bio").notNull().default(""),
  photo: text("photo"),
  expertise: json<string[]>("expertise").notNull().default([]),
  links: json<{ kind: string; url: string }[]>("links").notNull().default([]),
  order: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  technologies: json<string[]>("technologies").notNull().default([]),
  repoUrl: text("repo_url"),
  demoUrl: text("demo_url"),
  image: text("image"),
  contributors: json<string[]>("contributors").notNull().default([]),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  order: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const subscribers = sqliteTable(
  "subscribers",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    consentText: text("consent_text").notNull(),
    consentAt: integer("consent_at").notNull(),
    confirmed: integer("confirmed", { mode: "boolean" }).notNull().default(false),
    token: text("token").notNull(),
    unsubscribedAt: integer("unsubscribed_at"),
  },
  (t) => [uniqueIndex("subscribers_email_idx").on(t.email)],
);

export const syncLog = sqliteTable("sync_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  provider: text("provider").notNull(),
  ok: integer("ok", { mode: "boolean" }).notNull(),
  created: integer("created").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  message: text("message").notNull().default(""),
  at: integer("at").notNull(),
});

export type EventRow = typeof events.$inferSelect;
export type NewEventRow = typeof events.$inferInsert;
export type SpeakerRow = typeof speakers.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
