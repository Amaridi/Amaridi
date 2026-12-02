import { site } from "@/lib/site";
import { gdgProvider } from "./gdg";
import { icsProvider } from "./ics";
import type { EventProvider } from "../types";

/** Remote providers run by the scheduled sync. Order = priority for dedup. */
export function remoteProviders(): EventProvider[] {
  const list: EventProvider[] = [];
  const chapter = process.env.GDG_CHAPTER_URL ?? site.chapterUrl;
  if (chapter) list.push(gdgProvider(chapter));
  if (process.env.EVENTS_ICS_URL) list.push(icsProvider(process.env.EVENTS_ICS_URL));
  return list;
}
