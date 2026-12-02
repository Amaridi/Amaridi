import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { GdgMark } from "@/components/icons";
import { logout } from "../actions";

const NAV = [
  ["/admin", "Overview"], ["/admin/events", "Events"], ["/admin/speakers", "Speakers"],
  ["/admin/projects", "Projects"], ["/admin/settings", "Site settings"], ["/admin/subscribers", "Subscribers"],
];

export default async function Panel({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="mx-auto flex max-w-[1300px] flex-col gap-8 px-5 py-8 lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 lg:sticky lg:top-8 lg:h-fit lg:w-56">
        <Link href="/" className="flex items-center gap-3"><GdgMark size={32} /><span className="text-sm font-semibold">GDG EPITA · Admin</span></Link>
        <nav className="flex flex-wrap gap-1 lg:flex-col">
          {NAV.map(([href, label]) => <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-ink">{label}</Link>)}
        </nav>
        <div className="text-xs text-dim">
          <p className="truncate">{session.email}</p>
          <form action={logout}><button className="mt-2 text-muted underline hover:text-ink">Sign out</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
