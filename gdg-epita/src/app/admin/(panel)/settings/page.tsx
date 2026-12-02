import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { ActionForm, Field } from "@/components/admin/ActionForm";
import { updateSettings } from "../../actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div>
      <h1 className="mb-6 text-3xl font-semibold">Site settings</h1>
      <ActionForm action={updateSettings} className="flex flex-col gap-5 rounded-2xl border hairline bg-panel p-6">
        <Field label="Announcement banner" hint="Shown above the navigation. Leave empty to hide."><input name="announcement" defaultValue={s.announcement} className="field" /></Field>
        <Field label="Hero headline" hint='Use \n for a line break. Empty = "We build\nwhat&apos;s next."'><input name="heroHeadline" defaultValue={s.heroHeadline.replace(/\n/g, "\\n")} className="field" /></Field>
        <Field label="Hero statement"><textarea name="heroStatement" rows={2} defaultValue={s.heroStatement} className="field" /></Field>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Join URL *" hint="Where 'Join' buttons go (chapter page by default)."><input name="joinUrl" type="url" required defaultValue={s.joinUrl} className="field" /></Field>
          <Field label="Contact e-mail"><input name="contactEmail" type="email" defaultValue={s.contactEmail} className="field" /></Field>
        </div>
        <Field label="Social links" hint="One per line: kind | label | url — kinds: github, linkedin, instagram, x, discord, youtube, gdg"><textarea name="socials" rows={5} defaultValue={s.socials.map((x) => `${x.kind} | ${x.label} | ${x.url}`).join("\n")} className="field font-mono text-xs" /></Field>
        <Field label="Verified community figures" hint="One per line: value | label | source (e.g. 200+ | Members | GDG Community, Sept 2026). Leave empty to show live counts computed from events. Only enter figures you can verify."><textarea name="stats" rows={4} defaultValue={s.stats.map((x) => `${x.value} | ${x.label} | ${x.source}`).join("\n")} className="field font-mono text-xs" /></Field>
      </ActionForm>
    </div>
  );
}
