"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { createSession, destroySession, requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db/client";
import { getSettings, saveSettings, SettingsSchema } from "@/lib/content";
import { importGdgEventUrl } from "@/lib/events/providers/gdg";
import { parseIcs } from "@/lib/events/providers/ics";
import { parseCsvEvents, parseJsonEvents } from "@/lib/events/providers/file";
import { runSync, upsertEvents } from "@/lib/events/sync";
import { slugify, zonedToUtc } from "@/lib/events/normalize";

export type ActionState = { ok?: boolean; message?: string };

const refresh = () => revalidatePath("/", "layout");
const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const nullable = (fd: FormData, k: string) => str(fd, k) || null;
const num = (fd: FormData, k: string) => (str(fd, k) === "" ? null : Number(str(fd, k)));
const url = z.string().url().or(z.literal("")).nullable();

function parisLocal(v: string): number | null {
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? zonedToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], 0, "Europe/Paris") : null;
}

// ── auth ────────────────────────────────────────────────
const attempts = new Map<string, number[]>();
export async function passwordLogin(_: ActionState, fd: FormData): Promise<ActionState> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { message: "Password login is disabled." };
  const now = Date.now();
  const recent = (attempts.get("pw") ?? []).filter((t) => now - t < 15 * 60_000);
  if (recent.length >= 8) return { message: "Too many attempts. Wait 15 minutes." };
  attempts.set("pw", [...recent, now]);
  const got = Buffer.from(str(fd, "password"));
  const exp = Buffer.from(expected);
  if (got.length !== exp.length || !timingSafeEqual(got, exp)) {
    await new Promise((r) => setTimeout(r, 600));
    return { message: "Wrong password." };
  }
  await createSession("organizer@password", "password");
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// ── events ──────────────────────────────────────────────
const EventForm = z.object({
  title: z.string().min(2, "Title is required"),
  type: z.string().min(1),
  startsAt: z.number({ invalid_type_error: "Start date is required" }),
  endsAt: z.number().nullable(),
  registrationUrl: url,
  coverImage: url,
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
});

export async function saveEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const data = {
    title: str(fd, "title"),
    type: str(fd, "type") || "Meetup",
    summary: str(fd, "summary"),
    description: str(fd, "description"),
    tags: fd.getAll("tags").map(String),
    startsAt: parisLocal(str(fd, "startsAt")) as number,
    endsAt: parisLocal(str(fd, "endsAt")),
    venueName: nullable(fd, "venueName"),
    address: nullable(fd, "address"),
    city: nullable(fd, "city"),
    country: nullable(fd, "country"),
    lat: num(fd, "lat"),
    lng: num(fd, "lng"),
    online: fd.get("online") === "on",
    coverImage: nullable(fd, "coverImage"),
    registrationUrl: nullable(fd, "registrationUrl"),
    status: (str(fd, "status") === "cancelled" ? "cancelled" : "scheduled") as "scheduled" | "cancelled",
    featured: fd.get("featured") === "on",
    hidden: fd.get("hidden") === "on",
    speakerIds: fd.getAll("speakerIds").map(String),
    resources: lines(fd.get("resources")).map((l) => {
      const [label, u] = l.includes("|") ? l.split("|").map((s) => s.trim()) : [l, l];
      return { label, url: u };
    }).filter((r) => /^https?:\/\//.test(r.url)),
    photos: lines(fd.get("photos")).filter((u) => /^https?:\/\//.test(u)),
    recap: str(fd, "recap"),
  };
  const check = EventForm.safeParse(data);
  if (!check.success) return { message: check.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  if (data.endsAt && data.endsAt < data.startsAt) return { message: "End must be after start." };

  const db = await getDb();
  const now = Date.now();
  if (id) {
    const [prev] = await db.select().from(schema.events).where(eq(schema.events.id, id)).limit(1);
    if (!prev) return { message: "Event not found." };
    // lock every field the organizer changed on a synced event so the next sync keeps the edit
    const locked = new Set(fd.get("unlock") === "on" ? [] : prev.lockedFields);
    if (prev.source !== "manual")
      for (const [k, v] of Object.entries(data))
        if (JSON.stringify((prev as Record<string, unknown>)[k]) !== JSON.stringify(v)) locked.add(k);
    await db.update(schema.events).set({ ...data, lockedFields: [...locked], updatedAt: now }).where(eq(schema.events.id, id));
  } else {
    let slug = slugify(`${data.title}-${new Date(data.startsAt).toISOString().slice(0, 10)}`);
    const clash = await db.select({ id: schema.events.id }).from(schema.events).where(eq(schema.events.slug, slug)).limit(1);
    if (clash.length) slug += `-${Math.random().toString(36).slice(2, 6)}`;
    await db.insert(schema.events).values({ id: crypto.randomUUID(), slug, source: "manual", externalId: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now });
  }
  if (data.featured) {
    // only one featured event at a time
    const all = await db.select({ id: schema.events.id, title: schema.events.title, featured: schema.events.featured }).from(schema.events).where(eq(schema.events.featured, true));
    for (const e of all) if (e.id !== id && e.title !== data.title) await db.update(schema.events).set({ featured: false }).where(eq(schema.events.id, e.id));
  }
  refresh();
  redirect("/admin/events?saved=1");
}

export async function deleteEvent(fd: FormData) {
  await requireAdmin();
  const db = await getDb();
  const id = str(fd, "id");
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id)).limit(1);
  // synced events are hidden rather than deleted, otherwise the next sync would re-create them
  if (ev && ev.source !== "manual") await db.update(schema.events).set({ hidden: true, updatedAt: Date.now() }).where(eq(schema.events.id, id));
  else await db.delete(schema.events).where(eq(schema.events.id, id));
  refresh();
  redirect("/admin/events");
}

// ── import & sync ───────────────────────────────────────
export async function importEvents(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const gdgUrl = str(fd, "gdgUrl");
    if (gdgUrl) {
      const ev = await importGdgEventUrl(gdgUrl);
      const r = await upsertEvents("gdg", [ev]);
      refresh();
      return { ok: true, message: `“${ev.title}” imported (${r.created} created, ${r.updated} updated).` };
    }
    const file = fd.get("file");
    let text = str(fd, "paste");
    let name = "paste";
    if (file instanceof File && file.size) {
      if (file.size > 2_000_000) return { message: "File too large (max 2 MB)." };
      text = await file.text();
      name = file.name.toLowerCase();
    }
    if (!text) return { message: "Provide a GDG event URL, a file or pasted content." };
    const kind = name.endsWith(".ics") || text.startsWith("BEGIN:VCALENDAR") ? "ics" : name.endsWith(".csv") || (!text.trimStart().startsWith("[") && !text.trimStart().startsWith("{")) ? "csv" : "json";
    const parsed = kind === "ics" ? { events: parseIcs(text), errors: [] as string[] } : kind === "csv" ? parseCsvEvents(text) : parseJsonEvents(text);
    const r = await upsertEvents(kind, parsed.events);
    refresh();
    return { ok: !parsed.errors.length, message: `${kind.toUpperCase()}: ${r.created} created, ${r.updated} updated, ${r.skipped} unchanged.${parsed.errors.length ? ` ${parsed.errors.length} row(s) rejected — ${parsed.errors.slice(0, 3).join(" | ")}` : ""}` };
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Import failed." };
  }
}

export async function syncNow(): Promise<ActionState> {
  await requireAdmin();
  const res = await runSync();
  refresh();
  return { ok: res.every((r) => r.ok), message: res.map((r) => `${r.provider}: ${r.ok ? `${r.created} new, ${r.updated} updated` : `failed — ${r.message}`}`).join(" · ") || "No provider configured." };
}

// ── speakers ────────────────────────────────────────────
function parseLinks(v: FormDataEntryValue | null) {
  return lines(v).map((l) => {
    const u = l.trim();
    const kind = /github\.com/.test(u) ? "github" : /linkedin\.com/.test(u) ? "linkedin" : /(x|twitter)\.com/.test(u) ? "x" : /instagram\.com/.test(u) ? "instagram" : /youtube\.com/.test(u) ? "youtube" : "web";
    return { kind, url: u };
  }).filter((l) => /^https?:\/\//.test(l.url));
}

export async function saveSpeaker(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  if (name.length < 2) return { message: "Name is required." };
  const photo = nullable(fd, "photo");
  if (photo && !/^https?:\/\//.test(photo)) return { message: "Photo must be an https URL." };
  const data = {
    name, role: str(fd, "role"), company: str(fd, "company"), bio: str(fd, "bio"), photo,
    expertise: str(fd, "expertise").split(",").map((s) => s.trim()).filter(Boolean),
    links: parseLinks(fd.get("links")), order: Number(str(fd, "order") || 0),
  };
  const db = await getDb();
  const id = str(fd, "id");
  if (id) await db.update(schema.speakers).set(data).where(eq(schema.speakers.id, id));
  else await db.insert(schema.speakers).values({ id: crypto.randomUUID(), ...data, createdAt: Date.now() });
  refresh();
  return { ok: true, message: `Speaker “${name}” saved.` };
}

export async function deleteSpeaker(fd: FormData) {
  await requireAdmin();
  const db = await getDb();
  await db.delete(schema.speakers).where(eq(schema.speakers.id, str(fd, "id")));
  refresh();
}

// ── projects ────────────────────────────────────────────
export async function saveProject(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = str(fd, "title");
  if (title.length < 2) return { message: "Title is required." };
  for (const k of ["repoUrl", "demoUrl", "image"]) if (str(fd, k) && !/^https?:\/\//.test(str(fd, k))) return { message: `${k} must be an http(s) URL.` };
  const data = {
    title, description: str(fd, "description"),
    technologies: str(fd, "technologies").split(",").map((s) => s.trim()).filter(Boolean),
    contributors: str(fd, "contributors").split(",").map((s) => s.trim()).filter(Boolean),
    repoUrl: nullable(fd, "repoUrl"), demoUrl: nullable(fd, "demoUrl"), image: nullable(fd, "image"),
    featured: fd.get("featured") === "on", order: Number(str(fd, "order") || 0),
  };
  const db = await getDb();
  const id = str(fd, "id");
  if (id) await db.update(schema.projects).set(data).where(eq(schema.projects.id, id));
  else await db.insert(schema.projects).values({ id: crypto.randomUUID(), ...data, createdAt: Date.now() });
  refresh();
  return { ok: true, message: `Project “${title}” saved.` };
}

export async function deleteProject(fd: FormData) {
  await requireAdmin();
  const db = await getDb();
  await db.delete(schema.projects).where(eq(schema.projects.id, str(fd, "id")));
  refresh();
}

// ── settings ────────────────────────────────────────────
export async function updateSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const current = await getSettings();
  const socials = lines(fd.get("socials")).map((l) => {
    const [kind, label, u] = l.split("|").map((s) => s.trim());
    return { kind, label, url: u };
  });
  const stats = lines(fd.get("stats")).map((l) => {
    const [value, label, source] = l.split("|").map((s) => s.trim());
    return { value, label, source: source ?? "" };
  });
  const next = SettingsSchema.safeParse({
    ...current,
    announcement: str(fd, "announcement"), heroHeadline: str(fd, "heroHeadline").replace(/\\n/g, "\n"), heroStatement: str(fd, "heroStatement"),
    joinUrl: str(fd, "joinUrl"), contactEmail: str(fd, "contactEmail"), socials, stats,
  });
  if (!next.success) return { message: next.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  await saveSettings(next.data);
  refresh();
  return { ok: true, message: "Settings saved." };
}
