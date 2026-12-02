import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarPlus, Clock, ExternalLink, Globe2, MapPin } from "lucide-react";
import { getEvent, listEvents, relatedEvents } from "@/lib/events/queries";
import { listSpeakers } from "@/lib/content";
import { fmtRange, googleCalendarUrl, mapsDirections, techMeta } from "@/lib/format";
import { site } from "@/lib/site";
import { Countdown } from "@/components/events/Countdown";
import { EventCard, StatusPill } from "@/components/events/EventCard";
import { EventMap } from "@/components/map/EventMap";
import { ShareButton } from "@/components/events/ShareButton";
import { SplitText } from "@/components/motion/SplitText";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { SocialIcon } from "@/components/icons";

export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const ev = await getEvent((await params).slug);
  if (!ev) return { title: "Event not found" };
  return {
    title: ev.title,
    description: ev.summary || `${ev.type} by ${site.name}`,
    alternates: { canonical: `/events/${ev.slug}` },
    openGraph: { type: "article", title: ev.title, description: ev.summary },
  };
}

export default async function EventPage({ params }: Params) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev) notFound();
  const [all, speakers] = await Promise.all([listEvents(), listSpeakers()]);
  const related = relatedEvents(all, ev);
  const evSpeakers = speakers.filter((s) => ev.speakerIds.includes(s.id));
  const hasMap = !ev.online && ev.lat != null && ev.lng != null;
  const past = ev.state === "past";

  const ld = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: ev.title,
    description: ev.summary || ev.description.slice(0, 300),
    startDate: new Date(ev.startsAt).toISOString(),
    ...(ev.endsAt ? { endDate: new Date(ev.endsAt).toISOString() } : {}),
    eventStatus: ev.status === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: ev.online ? "https://schema.org/OnlineEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
    location: ev.online
      ? { "@type": "VirtualLocation", url: ev.registrationUrl ?? site.url }
      : { "@type": "Place", name: ev.venueName ?? site.campus.name, address: ev.address ?? "", ...(ev.lat != null ? { geo: { "@type": "GeoCoordinates", latitude: ev.lat, longitude: ev.lng } } : {}) },
    image: ev.coverImage ? [ev.coverImage] : [`${site.url}/events/${ev.slug}/opengraph-image`],
    organizer: { "@type": "Organization", name: site.name, url: site.url },
    ...(ev.registrationUrl ? { offers: { "@type": "Offer", url: ev.registrationUrl, price: 0, priceCurrency: "EUR", availability: "https://schema.org/InStock" } } : {}),
    performer: evSpeakers.map((s) => ({ "@type": "Person", name: s.name })),
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {/* banner */}
      <header className="relative overflow-hidden pt-28">
        <div className="absolute inset-0" aria-hidden>
          {ev.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ev.coverImage} alt="" className="size-full object-cover opacity-35 blur-[2px]" />
          ) : (
            <div className="grid-bg size-full" style={{ background: `radial-gradient(circle at 80% 20%, ${techMeta(ev.tags[0] ?? "ai").color}33, transparent 50%), #050607` }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-void/40 via-void/80 to-void" />
        </div>
        <div className="relative mx-auto max-w-[1400px] px-5 pb-16 pt-10 md:px-6 md:pb-24">
          <Link href="/events" className="mb-10 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> All events</Link>
          <div className="mb-6 flex flex-wrap gap-2">
            <StatusPill state={ev.state} />
            <span className="chip">{ev.type}</span>
            {ev.tags.map((t) => (
              <span key={t} className="chip" style={{ borderColor: `${techMeta(t).color}66` }}><span className="size-1.5 rounded-full" style={{ background: techMeta(t).color }} />{techMeta(t).label}</span>
            ))}
          </div>
          <SplitText as="h1" text={ev.title} stagger={0.03} className={`display max-w-5xl ${ev.title.length > 60 ? "text-[clamp(2rem,4.6vw,4.4rem)]" : "text-[clamp(2.4rem,6.5vw,6rem)]"}`} />
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="flex flex-col gap-3 text-muted">
              <p className="flex items-center gap-3"><Clock size={16} /> {fmtRange(ev.startsAt, ev.endsAt)} <span className="font-mono text-xs text-dim">(Paris time)</span></p>
              <p className="flex items-center gap-3">{ev.online ? <Globe2 size={16} /> : <MapPin size={16} />} {ev.online ? "Online event" : [ev.venueName, ev.address].filter(Boolean).join(" — ") || "Venue to be announced"}</p>
            </div>
            {ev.state === "upcoming" && <Countdown to={ev.startsAt} />}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            {ev.registrationUrl && !past && ev.state !== "cancelled" && (
              <Magnetic>
                <a href={ev.registrationUrl} target="_blank" rel="noopener" className="btn btn-primary" data-cursor="register">Register on GDG Community <ArrowUpRight size={16} /></a>
              </Magnetic>
            )}
            {!past && ev.state !== "cancelled" && (
              <a href={googleCalendarUrl(ev)} target="_blank" rel="noopener" className="btn btn-ghost"><CalendarPlus size={16} /> Add to calendar</a>
            )}
            <ShareButton title={ev.title} />
            {ev.sourceUrl && ev.sourceUrl !== ev.registrationUrl && (
              <a href={ev.sourceUrl} target="_blank" rel="noopener" className="btn btn-ghost"><ExternalLink size={16} /> Original page</a>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-16 px-5 pb-24 md:px-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {past && ev.recap && (
            <Reveal className="mb-12 rounded-[24px] border border-g-yellow/30 bg-g-yellow/[0.05] p-7">
              <p className="kicker mb-3 !text-g-yellow">Recap</p>
              <div className="prose-event whitespace-pre-line text-lg leading-relaxed">{ev.recap}</div>
            </Reveal>
          )}
          <p className="kicker mb-5">About this event</p>
          <div className="prose-event whitespace-pre-line text-lg leading-relaxed text-ink/85">{ev.description || ev.summary || "Details coming soon on the official event page."}</div>

          {ev.photos.length > 0 && (
            <section className="mt-16" aria-label="Photos">
              <p className="kicker mb-5">Photos</p>
              <div className="columns-2 gap-3 md:columns-3">
                {ev.photos.map((p, i) => (
                  <Reveal key={p} delay={(i % 3) * 0.08} className="mb-3 overflow-hidden rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt={`${ev.title} — photo ${i + 1}`} loading="lazy" className="w-full transition-transform duration-700 hover:scale-105" />
                  </Reveal>
                ))}
              </div>
            </section>
          )}

          {hasMap && (
            <section className="mt-16" aria-label="Location">
              <p className="kicker mb-5">Location</p>
              <EventMap lat={ev.lat!} lng={ev.lng!} venue={ev.venueName ?? "Venue"} address={ev.address} directionsUrl={mapsDirections(ev)} />
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-10">
          {evSpeakers.length > 0 && (
            <div>
              <p className="kicker mb-4">Speakers</p>
              <ul className="space-y-3">
                {evSpeakers.map((s) => (
                  <li key={s.id} className="flex items-center gap-4 rounded-2xl border hairline p-4">
                    {s.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.photo} alt="" className="size-14 rounded-full object-cover" />
                    ) : (
                      <span className="flex size-14 items-center justify-center rounded-full bg-white/5 font-semibold">{s.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-sm text-muted">{[s.role, s.company].filter(Boolean).join(" · ")}</p>
                      <div className="mt-1 flex gap-2 text-muted">
                        {s.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener" aria-label={l.kind} className="hover:text-ink"><SocialIcon kind={l.kind} size={14} /></a>)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ev.resources.length > 0 && (
            <div>
              <p className="kicker mb-4">Resources</p>
              <ul className="space-y-2">
                {ev.resources.map((r) => (
                  <li key={r.url}><a href={r.url} target="_blank" rel="noopener" className="flex items-center justify-between rounded-xl border hairline p-3 text-sm hover:border-line-strong">{r.label} <ArrowUpRight size={14} /></a></li>
                ))}
              </ul>
            </div>
          )}
          <div className="rounded-2xl border hairline p-5 text-sm text-muted">
            <p className="kicker mb-2">Source</p>
            {ev.source === "gdg" ? "Synced from the official GDG Community chapter page." : ev.source === "manual" ? "Published by the chapter organizers." : `Imported from ${ev.source.toUpperCase()}.`}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-5 pb-32 md:px-6" aria-label="Related events">
          <p className="kicker mb-6">Related events</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
          </div>
        </section>
      )}
    </article>
  );
}
