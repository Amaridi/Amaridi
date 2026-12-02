/** Minimal RFC 5545 VEVENT parser (no dependency). Handles folding, TZID, UTC, all-day, GEO, escapes. */
import { fetchText } from "./http";
import { inferTags, inferType, summarize, zonedToUtc } from "../normalize";
import type { EventProvider, ImportedEvent } from "../types";

type Prop = { value: string; params: Record<string, string> };

function unescape(v: string) {
  return v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\;/g, ";").replace(/\\\\/g, "\\");
}

function parseDate(p: Prop | undefined, fallbackTz: string): number | null {
  if (!p) return null;
  const m = p.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0", s = "0", z] = m;
  if (z) return Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  return zonedToUtc(+y, +mo, +d, +h, +mi, +s, p.params.TZID || fallbackTz);
}

export function parseIcs(text: string, fallbackTz = "Europe/Paris"): ImportedEvent[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const events: ImportedEvent[] = [];
  let cur: Record<string, Prop> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") cur = {};
    else if (line === "END:VEVENT" && cur) {
      const start = parseDate(cur.DTSTART, fallbackTz);
      const title = cur.SUMMARY ? unescape(cur.SUMMARY.value) : "";
      if (start && title) {
        const description = cur.DESCRIPTION ? unescape(cur.DESCRIPTION.value) : "";
        const location = cur.LOCATION ? unescape(cur.LOCATION.value) : "";
        const [lat, lng] = (cur.GEO?.value ?? "").split(";").map(Number);
        const text = `${title} ${description} ${cur.CATEGORIES?.value ?? ""}`;
        const url = cur.URL?.value || description.match(/https?:\/\/\S+/)?.[0] || null;
        events.push({
          externalId: cur.UID?.value || `${start}-${title}`,
          title,
          startsAt: start,
          endsAt: parseDate(cur.DTEND, fallbackTz),
          description,
          summary: summarize(description),
          type: inferType(text),
          tags: inferTags(text),
          venueName: location.split(",")[0] || null,
          address: location || null,
          online: /^https?:\/\//.test(location) || /online|en ligne|meet\.google/i.test(location),
          lat: Number.isFinite(lat) ? lat : null,
          lng: Number.isFinite(lng) ? lng : null,
          registrationUrl: url,
          sourceUrl: url,
          status: cur.STATUS?.value === "CANCELLED" ? "cancelled" : "scheduled",
        });
      }
      cur = null;
    } else if (cur) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const [name, ...rawParams] = line.slice(0, idx).split(";");
      const params: Record<string, string> = {};
      for (const rp of rawParams) {
        const [k, v] = rp.split("=");
        if (k && v) params[k.toUpperCase()] = v.replace(/^"|"$/g, "");
      }
      cur[name.toUpperCase()] = { value: line.slice(idx + 1), params };
    }
  }
  return events;
}

export function icsProvider(url: string): EventProvider {
  return { id: "ics", label: "ICS calendar feed", fetch: async () => parseIcs(await fetchText(url)) };
}
