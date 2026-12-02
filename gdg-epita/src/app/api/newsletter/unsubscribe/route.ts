import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { site } from "@/lib/site";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (token.length < 16) return NextResponse.redirect(`${site.url}/newsletter?status=invalid`);
  const db = await getDb();
  const r = await db.update(schema.subscribers).set({ unsubscribedAt: Date.now(), confirmed: false }).where(eq(schema.subscribers.token, token)).returning();
  return NextResponse.redirect(`${site.url}/newsletter?status=${r.length ? "unsubscribed" : "invalid"}`);
}
