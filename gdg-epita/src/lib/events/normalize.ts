import { TECH, site } from "@/lib/site";
import type { ImportedEvent } from "./types";

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Canonical form used to detect the same event coming from two sources. */
export function normalizeUrl(u?: string | null) {
  if (!u) return null;
  try {
    const url = new URL(u);
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) if (k.startsWith("utm_")) url.searchParams.delete(k);
    return (url.host.replace(/^www\./, "") + url.pathname.replace(/\/+$/, "") + url.search).toLowerCase();
  } catch {
    return null;
  }
}

export function stripHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function inferTags(text: string): string[] {
  const t = ` ${text.toLowerCase()} `;
  return TECH.filter((tech) => tech.keywords.some((k) => t.includes(k))).map((x) => x.id);
}

export function inferType(text: string): string {
  const t = text.toLowerCase();
  if (/hackathon|hack night|buildathon/.test(t)) return "Hackathon";
  if (/study jam/.test(t)) return "Study Jam";
  if (/workshop|hands-on|hands on|atelier|codelab|bootcamp/.test(t)) return "Workshop";
  if (/devfest|conference|conférence|summit/.test(t)) return "Conference";
  if (/networking|afterwork|social|mixer/.test(t)) return "Networking";
  if (/talk|keynote|fireside|panel|session|evening/.test(t)) return "Talk";
  return "Meetup";
}

/** Fills coordinates for venues we know for certain (the EPITA campus). */
export function knownVenue(e: ImportedEvent): Partial<ImportedEvent> {
  if (e.lat != null && e.lng != null) return {};
  const hay = `${e.venueName ?? ""} ${e.address ?? ""} ${e.city ?? ""}`.toLowerCase();
  if (/epita|kremlin|rue voltaire/.test(hay)) {
    return {
      lat: site.campus.lat,
      lng: site.campus.lng,
      venueName: e.venueName || site.campus.name,
      address: e.address || site.campus.address,
      city: e.city || site.campus.city,
      country: e.country || site.campus.country,
    };
  }
  return {};
}

export function summarize(text: string, max = 220) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

/**
 * Converts a wall-clock time in an IANA zone to a UTC epoch (ms), without a tz library.
 */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, s: number, tz: string) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const offset = (at: number) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(at));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - at;
  };
  try {
    const first = guess - offset(guess);
    return guess - offset(first);
  } catch {
    return guess;
  }
}
