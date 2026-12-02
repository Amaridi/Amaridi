import type { Metadata } from "next";

export const metadata: Metadata = { title: "Organizer admin", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-graphite">{children}</div>;
}
