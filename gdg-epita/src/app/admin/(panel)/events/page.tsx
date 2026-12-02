import Link from "next/link";
import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db/client";
import { stateOf } from "@/lib/events/queries";

export const dynamic = "force-dynamic";

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const db = await getDb();
  const rows = await db.select().from(schema.events).orderBy(desc(schema.events.startsAt));
  const { saved } = await searchParams;
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Events</h1>
        <Link href="/admin/events/new" className="btn btn-primary !h-10 !px-5 text-sm">New event</Link>
      </div>
      {saved && <p className="mb-4 text-sm text-g-green">Saved.</p>}
      <div className="overflow-x-auto rounded-2xl border hairline bg-panel">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-xs text-dim"><tr><th className="p-3">Date</th><th>Title</th><th>Source</th><th>State</th><th>Flags</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className="border-t hairline hover:bg-white/[0.02]">
                <td className="p-3 font-mono text-xs">{new Date(e.startsAt).toLocaleDateString("en-GB", { timeZone: "Europe/Paris" })}</td>
                <td><Link href={`/admin/events/${e.id}`} className="font-medium hover:underline">{e.title}</Link></td>
                <td className="text-muted">{e.source}</td>
                <td className="text-muted">{stateOf(e)}</td>
                <td className="space-x-1 text-xs">
                  {e.featured && <span className="chip !text-g-yellow">featured</span>}
                  {e.hidden && <span className="chip">hidden</span>}
                  {e.lockedFields.length > 0 && <span className="chip" title={e.lockedFields.join(", ")}>{e.lockedFields.length} locked</span>}
                  {e.lat == null && !e.online && <span className="chip !text-g-red">no coords</span>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No events yet — run a sync, import a file, or create one.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
