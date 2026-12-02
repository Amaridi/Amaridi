import { NextResponse } from "next/server";
import { listEvents } from "@/lib/events/queries";

export const revalidate = 300;

/** Public, documented JSON feed of the chapter's events (see README). */
export async function GET() {
  const events = await listEvents();
  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      events: events.map((e) => ({
        id: e.id, slug: e.slug, title: e.title, summary: e.summary, type: e.type, tags: e.tags, state: e.state,
        start: new Date(e.startsAt).toISOString(), end: e.endsAt ? new Date(e.endsAt).toISOString() : null,
        venue: e.venueName, address: e.address, lat: e.lat, lng: e.lng, online: e.online,
        image: e.coverImage, registrationUrl: e.registrationUrl,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600", "Access-Control-Allow-Origin": "*" } },
  );
}
