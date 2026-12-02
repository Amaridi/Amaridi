import { requireAdmin } from "@/lib/auth";
import { listEvents } from "@/lib/events/queries";
import { recentSyncs } from "@/lib/events/sync";
import { ActionForm, Field, SyncButton } from "@/components/admin/ActionForm";
import { importEvents, syncNow } from "../actions";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Overview() {
  await requireAdmin();
  const [events, syncs] = await Promise.all([listEvents(), recentSyncs(8)]);
  const upcoming = events.filter((e) => e.state === "upcoming").length;
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-3xl font-semibold">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Published events", events.length], ["Upcoming", upcoming], ["Past", events.length - upcoming]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border hairline bg-panel p-5"><p className="text-3xl font-semibold">{v}</p><p className="text-sm text-muted">{l}</p></div>
        ))}
      </div>

      <section className="rounded-2xl border hairline bg-panel p-6">
        <h2 className="text-lg font-semibold">GDG Community sync</h2>
        <p className="mt-1 text-sm text-muted">
          Reads the public chapter page <a className="underline" href={process.env.GDG_CHAPTER_URL || site.chapterUrl} target="_blank" rel="noopener">{process.env.GDG_CHAPTER_URL || site.chapterUrl}</a>, then each event page&apos;s schema.org data.
          {process.env.EVENTS_ICS_URL ? " An ICS feed is also configured." : ""} Runs automatically via <code>/api/sync</code> (cron).
        </p>
        <div className="mt-4"><SyncButton action={syncNow} /></div>
        {syncs.length > 0 && (
          <table className="mt-6 w-full text-left text-sm">
            <thead className="text-xs text-dim"><tr><th className="py-1">When</th><th>Provider</th><th>Result</th></tr></thead>
            <tbody>
              {syncs.map((s) => (
                <tr key={s.id} className="border-t hairline">
                  <td className="py-2 pr-3 font-mono text-xs">{new Date(s.at).toLocaleString("en-GB", { timeZone: "Europe/Paris" })}</td>
                  <td className="pr-3">{s.provider}</td>
                  <td className={s.ok ? "text-g-green" : "text-g-red"}>{s.ok ? `+${s.created} / ~${s.updated} — ${s.message}` : s.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-2xl border hairline bg-panel p-6">
        <h2 className="text-lg font-semibold">Import events</h2>
        <p className="mb-5 mt-1 text-sm text-muted">Paste a single gdg.community.dev event URL, or upload a JSON / CSV / ICS file. Duplicates are merged automatically.</p>
        <ActionForm action={importEvents} submit="Import">
          <Field label="GDG Community event URL"><input name="gdgUrl" type="url" placeholder="https://gdg.community.dev/events/details/…" className="field" /></Field>
          <Field label="…or a file" hint="Format documented in the README (title, start, end, description, venue, address, lat, lng, image, registrationUrl, tags…)">
            <input name="file" type="file" accept=".json,.csv,.ics,application/json,text/csv,text/calendar" className="field" />
          </Field>
          <Field label="…or paste JSON / CSV / ICS"><textarea name="paste" rows={4} className="field font-mono text-xs" /></Field>
        </ActionForm>
      </section>
    </div>
  );
}
