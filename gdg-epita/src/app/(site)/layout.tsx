import { getSettings } from "@/lib/content";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { Loader } from "@/components/layout/Loader";
import { EasterEggs } from "@/components/layout/EasterEggs";
import { Cursor } from "@/components/motion/Cursor";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <SmoothScroll>
      <Loader />
      <Cursor />
      <EasterEggs />
      {settings.announcement && (
        <div className="relative z-[60] bg-ink px-4 py-2 text-center text-sm text-void">{settings.announcement}</div>
      )}
      <Nav joinUrl={settings.joinUrl} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
    </SmoothScroll>
  );
}
