import "server-only";
import { site } from "./site";

/** Sends the double opt-in e-mail through Resend if configured. Returns false when no provider is set. */
export async function sendConfirmation(email: string, token: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM;
  if (!key || !from) return false;
  const link = `${site.url}/api/newsletter/confirm?token=${token}`;
  const unsub = `${site.url}/api/newsletter/unsubscribe?token=${token}`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from, to: email, subject: "Confirm your GDG on Campus EPITA subscription",
      html: `<p>Hi! Please confirm you want to receive event announcements from ${site.name}.</p><p><a href="${link}">Confirm my subscription</a></p><p style="color:#888;font-size:12px">Not you? Ignore this e-mail, or <a href="${unsub}">remove this address</a>.</p>`,
    }),
  });
  return res.ok;
}
