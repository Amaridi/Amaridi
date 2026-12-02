/**
 * GDG community platform (gdg.community.dev, powered by Bevy).
 *
 * There is no documented public events API for chapters. Instead of relying on
 * undocumented JSON endpoints, this provider uses web standards the platform
 * publishes for machines:
 *   1. the public chapter page is scanned for links to `/events/details/...`;
 *   2. each public event page is parsed for schema.org `Event` JSON-LD
 *      (the format search engines consume), with OpenGraph meta as fallback.
 * The original event URL is preserved as the registration link.
 *
 * If Google/Bevy ever publish an official feed, implement a new EventProvider
 * and register it in providers/index.ts — nothing else changes.
 */
import { fetchText, mapLimit } from "./http";
import { inferTags, inferType, stripHtml, summarize } from "../normalize";
import type { EventProvider, ImportedEvent } from "../types";

const EVENT_LINK = /href=["']((?:https:\/\/gdg\.community\.dev)?\/events\/details\/[a-z0-9\-]+\/?)["']/gi;

export function extractEventLinks(html: string, base = "https://gdg.community.dev"): string[] {
  const set = new Set<string>();
  for (const m of html.matchAll(EVENT_LINK)) {
    const abs = new URL(m[1], base).toString();
    set.add(abs.endsWith("/") ? abs : abs + "/");
  }
  return [...set];
}

type LD = Record<string, unknown>;

function findLdEvent(html: string): LD | null {
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const b of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(b[1].trim());
    } catch {
      continue;
    }
    const queue: unknown[] = [data];
    while (queue.length) {
      const node = queue.shift();
      if (Array.isArray(node)) queue.push(...node);
      else if (node && typeof node === "object") {
        const o = node as LD;
        const t = o["@type"];
        const types = Array.isArray(t) ? t : [t];
        if (types.some((x) => typeof x === "string" && /Event$/.test(x))) return o;
        if (o["@graph"]) queue.push(o["@graph"]);
      }
    }
  }
  return null;
}

function meta(html: string, prop: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']*)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${prop}["']`, "i");
  const v = html.match(re)?.[1] ?? html.match(re2)?.[1];
  return v ? stripHtml(v) : undefined;
}

const str = (v: unknown): string | undefined =>
  typeof v === "string" ? v : Array.isArray(v) && typeof v[0] === "string" ? v[0] : undefined;

export function parseEventPage(html: string, url: string): ImportedEvent | null {
  const ld = findLdEvent(html);
  const title = str(ld?.name) ?? meta(html, "og:title");
  const start = str(ld?.startDate);
  if (!title || !start || Number.isNaN(Date.parse(start))) return null;

  const loc = (Array.isArray(ld?.location) ? ld?.location[0] : ld?.location) as LD | undefined;
  const addr = (loc?.address ?? {}) as LD | string;
  const geo = (loc?.geo ?? {}) as LD;
  const description = stripHtml(str(ld?.description) ?? meta(html, "og:description") ?? "");
  const image = ld?.image;
  const imageUrl =
    str(image) ?? (image && typeof image === "object" ? str((image as LD).url) : undefined) ?? meta(html, "og:image");
  const mode = str(ld?.eventAttendanceMode) ?? "";
  const online = /Online/i.test(mode) && !/Mixed/i.test(mode);
  const text = `${title} ${description}`;
  const offers = (Array.isArray(ld?.offers) ? ld?.offers[0] : ld?.offers) as LD | undefined;
  const lat = Number(geo.latitude);
  const lng = Number(geo.longitude);

  return {
    externalId: url.replace(/\/+$/, "").split("/").pop()!,
    title: stripHtml(title),
    startsAt: Date.parse(start),
    endsAt: str(ld?.endDate) ? Date.parse(str(ld?.endDate)!) : null,
    description,
    summary: summarize(description),
    type: inferType(text),
    tags: inferTags(text),
    venueName: str(loc?.name) ?? null,
    address:
      typeof addr === "string"
        ? addr
        : [str(addr.streetAddress), str(addr.postalCode), str(addr.addressLocality)].filter(Boolean).join(", ") || null,
    city: typeof addr === "string" ? null : str(addr.addressLocality) ?? null,
    country: typeof addr === "string" ? null : str(addr.addressCountry) ?? null,
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    online,
    coverImage: imageUrl ?? null,
    registrationUrl: str(offers?.url) ?? url,
    sourceUrl: url,
    status: /Cancelled/i.test(str(ld?.eventStatus) ?? "") ? "cancelled" : "scheduled",
  };
}

export async function importGdgEventUrl(url: string): Promise<ImportedEvent> {
  const u = new URL(url);
  if (u.hostname !== "gdg.community.dev" || !u.pathname.startsWith("/events/details/"))
    throw new Error("Expected a https://gdg.community.dev/events/details/... URL");
  const html = await fetchText(u.toString());
  const ev = parseEventPage(html, u.toString());
  if (!ev) throw new Error("No schema.org Event data (title + start date) found on that page");
  return ev;
}

export function gdgProvider(chapterUrl: string): EventProvider {
  return {
    id: "gdg",
    label: "GDG community platform",
    async fetch() {
      const html = await fetchText(chapterUrl);
      const links = extractEventLinks(html);
      const results = await mapLimit(links, 3, async (l) => parseEventPage(await fetchText(l), l));
      return results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
    },
  };
}
