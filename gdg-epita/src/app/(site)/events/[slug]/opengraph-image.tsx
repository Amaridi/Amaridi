import { getEvent } from "@/lib/events/queries";
import { fmtRange } from "@/lib/format";
import { ogCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Event card";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const ev = await getEvent((await params).slug);
  if (!ev) return ogCard({ kicker: "Event", title: "Event not found" });
  return ogCard({ kicker: ev.type, title: ev.title, meta: `${fmtRange(ev.startsAt, ev.endsAt)}${ev.venueName ? ` · ${ev.venueName}` : ""}` });
}
