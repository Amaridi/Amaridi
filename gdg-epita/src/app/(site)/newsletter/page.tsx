import Link from "next/link";

const COPY: Record<string, [string, string]> = {
  confirmed: ["You're in.", "Your subscription is confirmed. We'll only write when there's an event worth your time."],
  unsubscribed: ["Unsubscribed.", "Your address won't receive any more e-mails from us. You can re-subscribe anytime."],
  invalid: ["Link expired.", "This link is invalid or was already used."],
};

export const metadata = { title: "Newsletter", robots: { index: false } };

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [title, text] = COPY[(await searchParams).status ?? ""] ?? COPY.invalid;
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-2xl flex-col justify-center px-5 pt-24">
      <h1 className="display text-7xl">{title}</h1>
      <p className="mt-6 text-lg text-muted">{text}</p>
      <Link href="/" className="btn btn-primary mt-10 self-start">Back home</Link>
    </div>
  );
}
