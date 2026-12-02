/** JSON and CSV imports share one documented schema (see README → "Event import format"). */
import { z } from "zod";
import { inferTags, inferType, slugify, summarize } from "../normalize";
import type { ImportedEvent } from "../types";

const dateish = z.union([z.string(), z.number()]).transform((v, ctx) => {
  const n = typeof v === "number" ? v : Date.parse(v);
  if (Number.isNaN(n)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid date: ${v}` });
    return z.NEVER;
  }
  return n;
});
const opt = z.string().trim().optional().nullable().transform((v) => v || null);
const num = z.union([z.number(), z.string()]).optional().nullable().transform((v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
});

export const ImportSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2),
  start: dateish,
  end: dateish.optional().nullable(),
  description: z.string().optional().default(""),
  type: z.string().optional(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  venue: opt,
  address: opt,
  city: opt,
  country: opt,
  lat: num,
  lng: num,
  online: z.union([z.boolean(), z.string()]).optional().transform((v) => v === true || v === "true" || v === "1"),
  image: opt,
  registrationUrl: opt,
  cancelled: z.union([z.boolean(), z.string()]).optional().transform((v) => v === true || v === "true"),
});

function toImported(raw: z.infer<typeof ImportSchema>): ImportedEvent {
  const text = `${raw.title} ${raw.description}`;
  const tags = typeof raw.tags === "string" ? raw.tags.split(/[|;,]/).map((s) => s.trim()).filter(Boolean) : raw.tags;
  return {
    externalId: raw.id || `${slugify(raw.title)}-${new Date(raw.start).toISOString().slice(0, 10)}`,
    title: raw.title,
    startsAt: raw.start,
    endsAt: raw.end ?? null,
    description: raw.description,
    summary: summarize(raw.description),
    type: raw.type || inferType(text),
    tags: tags?.length ? tags : inferTags(text),
    venueName: raw.venue,
    address: raw.address,
    city: raw.city,
    country: raw.country,
    lat: raw.lat,
    lng: raw.lng,
    online: raw.online,
    coverImage: raw.image,
    registrationUrl: raw.registrationUrl,
    sourceUrl: raw.registrationUrl,
    status: raw.cancelled ? "cancelled" : "scheduled",
  };
}

export type ParseResult = { events: ImportedEvent[]; errors: string[] };

export function parseJsonEvents(text: string): ParseResult {
  const data = JSON.parse(text);
  const arr: unknown[] = Array.isArray(data) ? data : Array.isArray(data?.events) ? data.events : [];
  const events: ImportedEvent[] = [];
  const errors: string[] = [];
  arr.forEach((item, i) => {
    const r = ImportSchema.safeParse(item);
    if (r.success) events.push(toImported(r.data));
    else errors.push(`#${i + 1}: ${r.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`);
  });
  return { events, errors };
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === ";") row.push(field), (field = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field), rows.push(row), (row = []), (field = "");
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}

export function parseCsvEvents(text: string): ParseResult {
  const [header, ...rows] = parseCsv(text);
  if (!header) return { events: [], errors: ["Empty CSV"] };
  const keys = header.map((h) => h.trim());
  const objs = rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i]?.trim() ?? ""])));
  return parseJsonEvents(JSON.stringify(objs));
}
