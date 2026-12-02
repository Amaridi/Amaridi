import { listEvents } from "@/lib/events/queries";
import { site } from "@/lib/site";

export const revalidate = 300;

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const dt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const fold = (line: string) => line.match(/.{1,74}/g)!.join("\r\n ");

/** Subscribable iCalendar feed (RFC 5545) of every published event. */
export async function GET() {
  const events = await listEvents();
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GDG on Campus EPITA//Events//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${site.name}`, "X-WR-TIMEZONE:Europe/Paris",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT", `UID:${e.id}@gdg-epita`, `DTSTAMP:${dt(Date.now())}`, `DTSTART:${dt(e.startsAt)}`,
      `DTEND:${dt(e.endsAt ?? e.startsAt + 7_200_000)}`, `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(`${e.summary}\n\n${site.url}/events/${e.slug}`)}`,
      `URL:${e.registrationUrl ?? `${site.url}/events/${e.slug}`}`,
      ...(e.online ? ["LOCATION:Online"] : e.venueName || e.address ? [`LOCATION:${esc([e.venueName, e.address].filter(Boolean).join(", "))}`] : []),
      ...(e.lat != null && e.lng != null ? [`GEO:${e.lat};${e.lng}`] : []),
      `STATUS:${e.status === "cancelled" ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="gdg-epita.ics"', "Cache-Control": "public, s-maxage=300" },
  });
}
