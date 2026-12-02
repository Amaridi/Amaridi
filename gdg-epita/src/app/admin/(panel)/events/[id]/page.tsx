import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db/client";
import { listSpeakers } from "@/lib/content";
import { EVENT_TYPES, TECH, site } from "@/lib/site";
import { ActionForm, Field } from "@/components/admin/ActionForm";
import { deleteEvent, saveEvent } from "../../../actions";

export const dynamic = "force-dynamic";

function toLocal(ms: number | null | undefined) {
  if (!ms) return "";
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms);
  const g = (t: string) => p.find((x) => x.type === t)?.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  const [ev] = id === "new" ? [null] : await db.select().from(schema.events).where(eq(schema.events.id, id)).limit(1);
  if (id !== "new" && !ev) notFound();
  const speakers = await listSpeakers();

  return (
    <div>
      <h1 className="mb-2 text-3xl font-semibold">{ev ? "Edit event" : "New event"}</h1>
      {ev && ev.source !== "manual" && (
        <p className="mb-6 rounded-xl border border-g-blue/30 bg-g-blue/5 p-3 text-sm text-muted">
          Synced from <b>{ev.source}</b>. Fields you change are locked so the next sync keeps your edit{ev.lockedFields.length ? ` (currently locked: ${ev.lockedFields.join(", ")})` : ""}.
        </p>
      )}
      <ActionForm action={saveEvent} className="grid gap-5 rounded-2xl border hairline bg-panel p-6 md:grid-cols-2">
        <input type="hidden" name="id" value={ev?.id ?? ""} />
        <div className="md:col-span-2"><Field label="Title *"><input name="title" required defaultValue={ev?.title} className="field" /></Field></div>
        <Field label="Type"><select name="type" defaultValue={ev?.type ?? "Workshop"} className="field">{EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Status"><select name="status" defaultValue={ev?.status ?? "scheduled"} className="field"><option value="scheduled">Scheduled</option><option value="cancelled">Cancelled</option></select></Field>
        <Field label="Start (Paris time) *"><input name="startsAt" type="datetime-local" required defaultValue={toLocal(ev?.startsAt)} className="field" /></Field>
        <Field label="End (Paris time)"><input name="endsAt" type="datetime-local" defaultValue={toLocal(ev?.endsAt)} className="field" /></Field>
        <div className="md:col-span-2">
          <Field label="Technologies">
            <div className="flex flex-wrap gap-3">
              {TECH.map((t) => (
                <label key={t.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="tags" value={t.id} defaultChecked={ev?.tags.includes(t.id)} /> {t.label}</label>
              ))}
            </div>
          </Field>
        </div>
        <div className="md:col-span-2"><Field label="Summary" hint="1–2 sentences shown on cards."><textarea name="summary" rows={2} defaultValue={ev?.summary} className="field" /></Field></div>
        <div className="md:col-span-2"><Field label="Description"><textarea name="description" rows={7} defaultValue={ev?.description} className="field" /></Field></div>
        <Field label="Registration URL" hint="Keep the original gdg.community.dev link."><input name="registrationUrl" type="url" defaultValue={ev?.registrationUrl ?? ""} className="field" /></Field>
        <Field label="Cover image URL"><input name="coverImage" type="url" defaultValue={ev?.coverImage ?? ""} className="field" /></Field>
        <Field label="Venue name"><input name="venueName" defaultValue={ev?.venueName ?? ""} placeholder={site.campus.name} className="field" /></Field>
        <Field label="Address"><input name="address" defaultValue={ev?.address ?? ""} placeholder={site.campus.address} className="field" /></Field>
        <Field label="City"><input name="city" defaultValue={ev?.city ?? ""} className="field" /></Field>
        <Field label="Country"><input name="country" defaultValue={ev?.country ?? ""} className="field" /></Field>
        <Field label="Latitude" hint={`EPITA campus: ${site.campus.lat}`}><input name="lat" type="number" step="any" defaultValue={ev?.lat ?? ""} className="field" /></Field>
        <Field label="Longitude" hint={`EPITA campus: ${site.campus.lng}`}><input name="lng" type="number" step="any" defaultValue={ev?.lng ?? ""} className="field" /></Field>
        <div className="flex flex-wrap gap-5 md:col-span-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="online" defaultChecked={ev?.online} /> Online event</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={ev?.featured} /> Featured on homepage</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="hidden" defaultChecked={ev?.hidden} /> Hidden from site</label>
          {ev && ev.lockedFields.length > 0 && <label className="flex items-center gap-2"><input type="checkbox" name="unlock" /> Unlock fields (let sync overwrite)</label>}
        </div>
        {speakers.length > 0 && (
          <div className="md:col-span-2">
            <Field label="Speakers">
              <div className="flex flex-wrap gap-3">
                {speakers.map((s) => <label key={s.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="speakerIds" value={s.id} defaultChecked={ev?.speakerIds.includes(s.id)} /> {s.name}</label>)}
              </div>
            </Field>
          </div>
        )}
        <div className="md:col-span-2 border-t hairline pt-5"><p className="text-sm font-semibold">Recap (for completed events)</p></div>
        <div className="md:col-span-2"><Field label="Recap text"><textarea name="recap" rows={4} defaultValue={ev?.recap} className="field" /></Field></div>
        <Field label="Photos" hint="One image URL per line."><textarea name="photos" rows={4} defaultValue={ev?.photos.join("\n")} className="field font-mono text-xs" /></Field>
        <Field label="Resources" hint="One per line: Label | https://…"><textarea name="resources" rows={4} defaultValue={ev?.resources.map((r) => `${r.label} | ${r.url}`).join("\n")} className="field font-mono text-xs" /></Field>
      </ActionForm>
      {ev && (
        <form action={deleteEvent} className="mt-6">
          <input type="hidden" name="id" value={ev.id} />
          <button className="text-sm text-g-red underline">{ev.source === "manual" ? "Delete this event" : "Hide this synced event"}</button>
        </form>
      )}
    </div>
  );
}
