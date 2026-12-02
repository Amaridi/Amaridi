import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/hero/Hero";
import { TechMarquee } from "@/components/sections/TechMarquee";
import { SectionHeader } from "@/components/sections/SectionHeader";
import { EventsExplorer } from "@/components/events/EventsExplorer";
import { FeaturedEvent } from "@/components/events/FeaturedEvent";
import { EventCard } from "@/components/events/EventCard";
import { CommunityGlobe } from "@/components/globe/CommunityGlobe";
import { buildVenues } from "@/lib/events/venues";
import { Activities } from "@/components/sections/Activities";
import { Constellation } from "@/components/sections/Constellation";
import { Timeline } from "@/components/sections/Timeline";
import { ActivityChart } from "@/components/sections/ActivityChart";
import { People } from "@/components/sections/People";
import { Projects } from "@/components/sections/Projects";
import { Join } from "@/components/sections/Join";
import { Counter } from "@/components/motion/Counter";
import { Reveal } from "@/components/motion/Reveal";
import { listEvents, splitEvents } from "@/lib/events/queries";
import { getSettings, listProjects, listSpeakers } from "@/lib/content";
import { site } from "@/lib/site";

export const revalidate = 300;

export default async function Home() {
  const [events, settings, speakers, projects] = await Promise.all([listEvents(), getSettings(), listSpeakers(), listProjects()]);
  const { upcoming, past, featured } = splitEvents(events);
  const venues = buildVenues(events);
  const techCount = new Set(events.flatMap((e) => e.tags)).size;

  const stats = settings.stats.length
    ? settings.stats.map((s) => ({ ...s, live: false }))
    : events.length
      ? [
          { label: "Events published", value: String(events.length), source: "", live: true },
          { label: "Upcoming", value: String(upcoming.length), source: "", live: true },
          { label: "Venues", value: String(venues.filter((v) => v.events.length).length || 1), source: "", live: true },
          { label: "Technologies covered", value: String(techCount), source: "", live: true },
        ]
      : [];

  const speakersWithEvents = speakers.map((s) => ({
    ...s,
    events: events.filter((e) => e.speakerIds.includes(s.id)).map((e) => ({ slug: e.slug, title: e.title })),
  }));
  const github = settings.socials.find((s) => s.kind === "github")?.url ?? "https://github.com/GDG-EPITA";
  const contactHref = settings.contactEmail ? `mailto:${settings.contactEmail}?subject=Talk%20proposal` : settings.joinUrl;

  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    sameAs: settings.socials.map((s) => s.url),
    location: { "@type": "Place", name: site.campus.name, address: site.campus.address },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
      <Hero
        headline={settings.heroHeadline || "We build\nwhat's next."}
        statement={settings.heroStatement || "The Google Developer Group of EPITA Paris. Workshops, talks and hackathons on AI, Cloud, Android, Flutter and the Web — open to every curious builder."}
        joinUrl={settings.joinUrl}
        nextEvent={upcoming[0] ? { title: upcoming[0].title, slug: upcoming[0].slug, startsAt: upcoming[0].startsAt } : null}
      />
      <TechMarquee />

      <section id="events" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-28 md:px-6 md:py-40">
        <SectionHeader index="01" kicker="Upcoming events" title={"Show up.\nShip something."} intro="Synced from our official GDG Community chapter page. Every registration button takes you to the original event page." />
        {featured && <FeaturedEvent event={featured} />}
        {upcoming.length > 0 ? (
          <EventsExplorer events={upcoming.filter((e) => e.id !== featured?.id).length ? upcoming.filter((e) => e.id !== featured?.id) : []} />
        ) : (
          <Reveal className="rounded-[28px] border border-dashed hairline p-8 md:p-12">
            <p className="text-2xl font-semibold tracking-tight">No upcoming event is published right now.</p>
            <p className="mt-2 max-w-xl text-muted">Join the chapter on GDG Community to get notified the moment the next one opens. Meanwhile, here is what we did recently.</p>
            <a href={settings.joinUrl} target="_blank" rel="noopener" className="btn btn-primary mt-6">Get notified <ArrowUpRight size={16} /></a>
            {past.length > 0 && (
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {past.slice(0, 3).map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
              </div>
            )}
          </Reveal>
        )}
        <div className="mt-10 flex justify-end">
          <Link href="/events" className="group flex items-center gap-2 text-sm text-muted hover:text-ink">
            Browse all events, calendar & archive <ArrowUpRight size={16} className="transition-transform group-hover:rotate-45" />
          </Link>
        </div>
      </section>

      <section id="community" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-28 md:px-6 md:pb-40">
        <SectionHeader index="02" kicker="Explore our community" title={"Rooted in Paris.\nPlugged into the world."} intro="Part of the global Google Developer Groups network. Spin the globe: every beacon is a venue where we've met." />
        {stats.length > 0 && (
          <div className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border hairline bg-line md:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal key={s.label} from="bottom" delay={i * 0.06} className="bg-void p-6 md:p-8">
                <Counter value={s.value} className="display block text-5xl md:text-7xl" />
                <p className="mt-3 text-sm text-muted">{s.label}</p>
                <p className="mt-1 font-mono text-[0.6rem] text-dim">{s.live ? "live · from event data" : s.source || "source: organizers"}</p>
              </Reveal>
            ))}
          </div>
        )}
        <CommunityGlobe events={events} />
        <div className="mt-6">
          <ActivityChart events={events} />
        </div>
      </section>

      <Activities />

      <section id="constellation" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-28 md:px-6 md:py-40">
        <SectionHeader index="04" kicker="Technology constellation" title={"One ecosystem.\nMany entry points."} intro="Click a node to see the sessions we've run on it." />
        <Constellation events={events} />
      </section>

      <section id="timeline" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-28 md:px-6 md:pb-40">
        <SectionHeader index="05" kicker="Timeline" title={"Our story,\nevent by event."} />
        <Timeline events={events} />
      </section>

      <section id="people" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-28 md:px-6 md:pb-40">
        <SectionHeader index="06" kicker="Speakers & contributors" title={"The people\nbehind the signal."} />
        <People speakers={speakersWithEvents} contactHref={contactHref} />
        <div id="projects" className="scroll-mt-24 pt-28 md:pt-40">
          <SectionHeader index="07" kicker="Projects & impact" title={"Built by\nour members."} />
          <Projects projects={projects} githubUrl={github} />
        </div>
      </section>

      <Join settings={settings} upcoming={upcoming} />
    </>
  );
}
