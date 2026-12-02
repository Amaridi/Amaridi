import type { EventRow } from "@/lib/db/schema";

export type EventStatus = "upcoming" | "live" | "past" | "cancelled";

export type PublicEvent = Omit<EventRow, "lockedFields" | "hidden" | "createdAt" | "updatedAt"> & {
  state: EventStatus;
};

/** What every provider must produce. Providers never touch the DB. */
export interface ImportedEvent {
  externalId: string;
  title: string;
  startsAt: number;
  endsAt?: number | null;
  summary?: string;
  description?: string;
  type?: string;
  tags?: string[];
  venueName?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  lat?: number | null;
  lng?: number | null;
  online?: boolean;
  coverImage?: string | null;
  registrationUrl?: string | null;
  sourceUrl?: string | null;
  status?: "scheduled" | "cancelled";
}

export interface EventProvider {
  id: "gdg" | "ics" | "json" | "csv";
  label: string;
  fetch(): Promise<ImportedEvent[]>;
}
