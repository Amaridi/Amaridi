import type { Metadata } from "next";
import { CalendarPlus } from "lucide-react";
import { listEvents } from "@/lib/events/queries";
import { EventsExplorer } from "@/components/events/EventsExplorer";
import { SplitText } from "@/components/motion/SplitText";
import { site } from "@/lib/site";

export const revalidate = 300;
export const metadata: Metadata = { title: "Events", description: `Upcoming and past events of ${site.name}: workshops, talks, hackathons.`, alternates: { canonical: "/events" } };

export default async function EventsPage() {
  const events = await listEvents();
  const upcoming = events.filter((e) => e.state === "upcoming" || e.state === "live").length;
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-32 pt-36 md:px-6 md:pt-44">
      <p className="kicker mb-5">{events.length} events · {upcoming} upcoming</p>
      <SplitText as="h1" text={"Every session,\none place."} className="display text-[clamp(3rem,9vw,8rem)]" />
      <div className="mb-14 mt-8 flex flex-wrap gap-3">
        <a href="/api/events.ics" className="btn btn-ghost !h-11 text-sm"><CalendarPlus size={16} /> Subscribe to the calendar (iCal)</a>
        <a href={site.chapterUrl} target="_blank" rel="noopener" className="btn btn-ghost !h-11 text-sm">Official chapter page ↗</a>
      </div>
      <EventsExplorer events={events} initialScope={upcoming ? "upcoming" : "past"} showScope />
    </div>
  );
}
