import { NextResponse, type NextRequest } from "next/server";
import { decodeJwt } from "jose";
import { allowedEmails, createSession } from "@/lib/auth";
import { site } from "@/lib/site";

const fail = (code: string) => NextResponse.redirect(`${site.url}/admin/login?error=${code}`);

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get("gdg_oauth_state")?.value) return fail("invalid_state");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${site.url}/api/auth/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return fail("token_exchange");
  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) return fail("no_id_token");

  // The ID token comes straight from Google's token endpoint over TLS (OIDC Core §3.1.3.7),
  // so decoding is sufficient; we still validate audience, issuer and expiry.
  const claims = decodeJwt(id_token);
  const email = String(claims.email ?? "").toLowerCase();
  const validIss = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (!validIss || claims.aud !== process.env.GOOGLE_CLIENT_ID || (claims.exp ?? 0) * 1000 < Date.now()) return fail("invalid_token");
  if (!claims.email_verified || !allowedEmails().includes(email)) return fail("not_authorized");

  await createSession(email, "google");
  const res = NextResponse.redirect(`${site.url}/admin`);
  res.cookies.delete("gdg_oauth_state");
  return res;
}
