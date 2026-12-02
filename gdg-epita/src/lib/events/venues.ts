import { site } from "@/lib/site";
import type { PublicEvent } from "./types";

export type Venue = { id: string; lat: number; lng: number; label: string; name: string; state: "upcoming" | "live" | "past" | "cancelled" | "hub"; events: PublicEvent[] };

/** Groups real events by venue (≈100 m precision). The campus is always the hub. */
export function buildVenues(events: PublicEvent[]): Venue[] {
  const map = new Map<string, Venue>();
  const hubKey = `${site.campus.lat.toFixed(3)},${site.campus.lng.toFixed(3)}`;
  map.set(hubKey, { id: hubKey, lat: site.campus.lat, lng: site.campus.lng, label: site.campus.name, name: site.campus.name, state: "hub", events: [] });
  for (const e of events) {
    if (e.lat == null || e.lng == null || e.online) continue;
    const key = `${e.lat.toFixed(3)},${e.lng.toFixed(3)}`;
    const v: Venue = map.get(key) ?? { id: key, lat: e.lat, lng: e.lng, label: e.venueName ?? e.city ?? "Venue", name: e.venueName ?? e.city ?? "Venue", state: e.state === "cancelled" ? "past" : e.state, events: [] };
    v.events.push(e);
    if (v.state !== "hub" && (e.state === "upcoming" || e.state === "live")) v.state = e.state;
    map.set(key, v);
  }
  return [...map.values()];
}
