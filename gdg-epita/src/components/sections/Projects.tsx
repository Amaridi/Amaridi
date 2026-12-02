"use client";
import { ArrowUpRight, Code2 } from "lucide-react";
import type { ProjectRow } from "@/lib/db/schema";
import { GithubIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/Reveal";

export function Projects({ projects, githubUrl }: { projects: ProjectRow[]; githubUrl: string }) {
  if (!projects.length)
    return (
      <Reveal className="relative overflow-hidden rounded-[28px] border hairline p-8 md:p-14">
        <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <Code2 className="mb-4 text-g-green" />
            <h3 className="text-3xl font-semibold tracking-tight">Member projects land here.</h3>
            <p className="mt-3 text-muted">Hackathon prototypes, workshop outcomes, open-source tools. Organizers publish each showcase with its repository, demo and contributors.</p>
          </div>
          <a href={githubUrl} target="_blank" rel="noopener" className="btn btn-ghost"><GithubIcon size={16} /> Our GitHub</a>
        </div>
      </Reveal>
    );

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {projects.map((p, i) => (
        <Reveal key={p.id} from={i % 2 ? "right" : "left"} delay={(i % 2) * 0.1} className={p.featured && i === 0 ? "md:col-span-2" : ""}>
          <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border hairline bg-panel/60 p-7 transition-colors hover:border-line-strong md:p-9">
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" loading="lazy" className="mb-6 aspect-[16/8] w-full rounded-2xl object-cover opacity-80" />
            )}
            <div className="flex flex-wrap gap-1.5">{p.technologies.map((t) => <span key={t} className="chip">{t}</span>)}</div>
            <h3 className="mt-5 text-3xl font-semibold tracking-tight">{p.title}</h3>
            <p className="mt-3 text-muted">{p.description}</p>
            {p.contributors.length > 0 && <p className="mt-4 font-mono text-xs text-dim">by {p.contributors.join(", ")}</p>}
            <div className="mt-auto flex gap-2 pt-6">
              {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noopener" className="btn btn-ghost !h-10 !px-4 text-sm"><GithubIcon size={15} /> Repository</a>}
              {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noopener" className="btn btn-primary !h-10 !px-4 text-sm">Live demo <ArrowUpRight size={15} /></a>}
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
