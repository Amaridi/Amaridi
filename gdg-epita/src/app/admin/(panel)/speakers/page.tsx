import { requireAdmin } from "@/lib/auth";
import { listSpeakers } from "@/lib/content";
import { ActionForm, Field } from "@/components/admin/ActionForm";
import { deleteSpeaker, saveSpeaker } from "../../actions";
import type { SpeakerRow } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

function SpeakerFields({ s }: { s?: SpeakerRow }) {
  return (
    <>
      <input type="hidden" name="id" value={s?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Name *"><input name="name" required defaultValue={s?.name} className="field" /></Field>
        <Field label="Role"><input name="role" defaultValue={s?.role} className="field" /></Field>
        <Field label="Company / school"><input name="company" defaultValue={s?.company} className="field" /></Field>
        <Field label="Photo URL (https)"><input name="photo" type="url" defaultValue={s?.photo ?? ""} className="field" /></Field>
        <Field label="Expertise" hint="Comma-separated"><input name="expertise" defaultValue={s?.expertise.join(", ")} className="field" /></Field>
        <Field label="Order"><input name="order" type="number" defaultValue={s?.order ?? 0} className="field" /></Field>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Bio"><textarea name="bio" rows={3} defaultValue={s?.bio} className="field" /></Field>
        <Field label="Links" hint="One URL per line (GitHub, LinkedIn, X… detected automatically)"><textarea name="links" rows={3} defaultValue={s?.links.map((l) => l.url).join("\n")} className="field font-mono text-xs" /></Field>
      </div>
    </>
  );
}

export default async function Speakers() {
  await requireAdmin();
  const speakers = await listSpeakers();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold">Speakers & contributors</h1>
      <p className="-mt-4 text-sm text-muted">Only publish people who agreed to appear on the site.</p>
      <section className="rounded-2xl border hairline bg-panel p-6">
        <h2 className="mb-4 font-semibold">Add a speaker</h2>
        <ActionForm action={saveSpeaker} submit="Add speaker" resetOnSuccess><SpeakerFields /></ActionForm>
      </section>
      {speakers.map((s) => (
        <details key={s.id} className="rounded-2xl border hairline bg-panel p-6">
          <summary className="cursor-pointer font-semibold">{s.name} <span className="font-normal text-muted">— {s.role}</span></summary>
          <div className="mt-5"><ActionForm action={saveSpeaker}><SpeakerFields s={s} /></ActionForm></div>
          <form action={deleteSpeaker} className="mt-4"><input type="hidden" name="id" value={s.id} /><button className="text-sm text-g-red underline">Delete</button></form>
        </details>
      ))}
    </div>
  );
}
