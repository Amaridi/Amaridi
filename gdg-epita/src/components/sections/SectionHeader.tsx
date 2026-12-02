import { SplitText } from "@/components/motion/SplitText";
import { Reveal } from "@/components/motion/Reveal";

export function SectionHeader({ index, kicker, title, intro, id }: { index: string; kicker: string; title: string; intro?: string; id?: string }) {
  return (
    <div className="mb-12 grid gap-6 md:mb-16 md:grid-cols-[1fr_minmax(0,420px)] md:items-end">
      <div>
        <Reveal from="left">
          <p className="kicker mb-5 flex items-center gap-3"><span className="font-mono text-ink">{index}</span><span className="h-px w-10 bg-line-strong" />{kicker}</p>
        </Reveal>
        <SplitText as="h2" text={title} className="display text-[clamp(2.6rem,7vw,6.2rem)]" />
        {id && <span id={id} />}
      </div>
      {intro && (
        <Reveal from="right" delay={0.15}>
          <p className="text-balance text-muted md:text-lg">{intro}</p>
        </Reveal>
      )}
    </div>
  );
}
