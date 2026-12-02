import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { runSync } from "@/lib/events/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Scheduled sync (Vercel Cron or any scheduler). Requires: Authorization: Bearer <CRON_SECRET>. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || got.length !== secret.length || !timingSafeEqual(Buffer.from(got), Buffer.from(secret)))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const results = await runSync();
  revalidatePath("/", "layout");
  return NextResponse.json({ results });
}
