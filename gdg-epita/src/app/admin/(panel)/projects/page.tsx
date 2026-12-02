import { requireAdmin } from "@/lib/auth";
import { listProjects } from "@/lib/content";
import { ActionForm, Field } from "@/components/admin/ActionForm";
import { deleteProject, saveProject } from "../../actions";
import type { ProjectRow } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

function ProjectFields({ p }: { p?: ProjectRow }) {
  return (
    <>
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title *"><input name="title" required defaultValue={p?.title} className="field" /></Field>
        <Field label="Technologies" hint="Comma-separated"><input name="technologies" defaultValue={p?.technologies.join(", ")} className="field" /></Field>
        <Field label="GitHub repository"><input name="repoUrl" type="url" defaultValue={p?.repoUrl ?? ""} className="field" /></Field>
        <Field label="Demo link"><input name="demoUrl" type="url" defaultValue={p?.demoUrl ?? ""} className="field" /></Field>
        <Field label="Image URL"><input name="image" type="url" defaultValue={p?.image ?? ""} className="field" /></Field>
        <Field label="Contributors" hint="Comma-separated names or @handles"><input name="contributors" defaultValue={p?.contributors.join(", ")} className="field" /></Field>
      </div>
      <Field label="Description"><textarea name="description" rows={3} defaultValue={p?.description} className="field" /></Field>
      <div className="flex gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={p?.featured} /> Featured</label>
        <label className="flex items-center gap-2">Order <input name="order" type="number" defaultValue={p?.order ?? 0} className="field !w-20" /></label>
      </div>
    </>
  );
}

export default async function Projects() {
  await requireAdmin();
  const projects = await listProjects();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold">Projects</h1>
      <section className="rounded-2xl border hairline bg-panel p-6">
        <h2 className="mb-4 font-semibold">Publish a project</h2>
        <ActionForm action={saveProject} submit="Publish" resetOnSuccess><ProjectFields /></ActionForm>
      </section>
      {projects.map((p) => (
        <details key={p.id} className="rounded-2xl border hairline bg-panel p-6">
          <summary className="cursor-pointer font-semibold">{p.title}</summary>
          <div className="mt-5"><ActionForm action={saveProject}><ProjectFields p={p} /></ActionForm></div>
          <form action={deleteProject} className="mt-4"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-g-red underline">Delete</button></form>
        </details>
      ))}
    </div>
  );
}
