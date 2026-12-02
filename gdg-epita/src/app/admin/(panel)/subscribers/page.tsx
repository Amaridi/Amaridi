import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export default async function Subscribers() {
  await requireAdmin();
  const db = await getDb();
  const rows = await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.consentAt));
  const active = rows.filter((r) => !r.unsubscribedAt);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Subscribers</h1>
        <a href="/admin/subscribers/export" className="btn btn-ghost !h-10 !px-5 text-sm">Export CSV</a>
      </div>
      <p className="mb-4 text-sm text-muted">{active.length} active · {active.filter((r) => r.confirmed).length} confirmed (double opt-in). Only e-mail confirmed addresses. Each record stores the exact consent text and timestamp.</p>
      <div className="overflow-x-auto rounded-2xl border hairline bg-panel">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-dim"><tr><th className="p-3">E-mail</th><th>Consent</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t hairline">
                <td className="p-3">{r.email}</td>
                <td className="font-mono text-xs">{new Date(r.consentAt).toLocaleString("en-GB", { timeZone: "Europe/Paris" })}</td>
                <td>{r.unsubscribedAt ? "unsubscribed" : r.confirmed ? "confirmed" : "pending"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
