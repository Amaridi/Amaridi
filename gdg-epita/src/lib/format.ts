import { site, TECH } from "./site";

const tz = site.timezone;

export function fmtDate(ms: number, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...opts }).format(ms);
}
export function fmtTime(ms: number) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(ms);
}
export function fmtRange(start: number, end?: number | null) {
  const d = fmtDate(start, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return end ? `${d} · ${fmtTime(start)} – ${fmtTime(end)}` : `${d} · ${fmtTime(start)}`;
}
export function dayParts(ms: number) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "2-digit", month: "short", year: "numeric" }).formatToParts(ms);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { day: g("day"), month: g("month").toUpperCase(), year: g("year") };
}
export function techMeta(id: string) {
  return TECH.find((t) => t.id === id) ?? { id, label: id, color: "#9aa0a6", keywords: [] };
}
export function mapsDirections(e: { lat: number | null; lng: number | null; address: string | null; venueName: string | null }) {
  const dest = e.lat != null && e.lng != null ? `${e.lat},${e.lng}` : encodeURIComponent([e.venueName, e.address].filter(Boolean).join(", "));
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}
export function googleCalendarUrl(e: { title: string; startsAt: number; endsAt: number | null; summary: string; address: string | null }) {
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = e.endsAt ?? e.startsAt + 2 * 3_600_000;
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${f(e.startsAt)}/${f(end)}`, details: e.summary, location: e.address ?? "" });
  return `https://calendar.google.com/calendar/render?${p}`;
}
