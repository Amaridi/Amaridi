import type { MetadataRoute } from "next";
import { listEvents } from "@/lib/events/queries";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await listEvents();
  return [
    { url: site.url, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/events`, changeFrequency: "daily", priority: 0.9 },
    ...events.map((e) => ({ url: `${site.url}/events/${e.slug}`, lastModified: new Date(e.startsAt), changeFrequency: "weekly" as const, priority: e.state === "upcoming" ? 0.8 : 0.5 })),
  ];
}
