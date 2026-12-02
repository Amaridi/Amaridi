import { isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb, schema } from "@/lib/db/client";

export async function GET() {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });
  const db = await getDb();
  const rows = await db.select().from(schema.subscribers).where(isNull(schema.subscribers.unsubscribedAt));
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const csv = ["email,confirmed,consent_at,unsubscribe_url", ...rows.map((r) => [q(r.email), r.confirmed, new Date(r.consentAt).toISOString(), q(`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/newsletter/unsubscribe?token=${r.token}`)].join(","))].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="gdg-epita-subscribers.csv"', "Cache-Control": "no-store" } });
}
