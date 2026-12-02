import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db/client";
import { CONSENT_TEXT } from "@/lib/consent";
import { sendConfirmation } from "@/lib/newsletter";

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(254), consent: z.literal(true), website: z.string().optional().nullable() });
const hits = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 5) return NextResponse.json({ message: "Too many attempts — try again in a minute." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Please enter a valid e-mail and tick the consent box." }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ message: "Thanks!" }); // honeypot: silently accept bots

  const db = await getDb();
  const [existing] = await db.select().from(schema.subscribers).where(eq(schema.subscribers.email, parsed.data.email)).limit(1);
  const token = existing?.token ?? crypto.randomUUID().replace(/-/g, "");
  if (existing) {
    await db.update(schema.subscribers).set({ unsubscribedAt: null, consentAt: now, consentText: CONSENT_TEXT }).where(eq(schema.subscribers.id, existing.id));
  } else {
    await db.insert(schema.subscribers).values({ id: crypto.randomUUID(), email: parsed.data.email, consentText: CONSENT_TEXT, consentAt: now, confirmed: false, token });
  }
  if (existing?.confirmed) return NextResponse.json({ message: "You're already subscribed. See you at the next event!" });
  const sent = await sendConfirmation(parsed.data.email, token).catch(() => false);
  return NextResponse.json({
    message: sent ? "Almost there — check your inbox to confirm your subscription." : "You're on the list. Organizers will confirm your subscription before the first send.",
  });
}
