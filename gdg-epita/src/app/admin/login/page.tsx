import { redirect } from "next/navigation";
import { authConfigured, getSession } from "@/lib/auth";
import { ActionForm, Field } from "@/components/admin/ActionForm";
import { GdgMark } from "@/components/icons";
import { passwordLogin } from "../actions";

const ERRORS: Record<string, string> = {
  not_authorized: "This Google account is not on the organizers allowlist (ADMIN_EMAILS).",
  invalid_state: "Login session expired. Please try again.",
  google_not_configured: "Google sign-in is not configured.",
  token_exchange: "Google sign-in failed. Check the OAuth client configuration.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const cfg = authConfigured();
  if (cfg.secret && (await getSession())) redirect("/admin");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm rounded-3xl border hairline bg-panel p-8">
        <GdgMark size={48} />
        <h1 className="mt-6 text-2xl font-semibold">Organizer access</h1>
        <p className="mt-1 text-sm text-muted">Restricted to GDG on Campus EPITA organizers.</p>
        {error && <p className="mt-4 rounded-xl bg-g-red/10 p-3 text-sm text-g-red">{ERRORS[error] ?? "Sign-in failed."}</p>}
        {!cfg.secret ? (
          <p className="mt-6 rounded-xl border border-g-yellow/40 p-4 text-sm text-g-yellow">Admin is disabled: set <code>AUTH_SECRET</code> (32+ chars) and <code>ADMIN_EMAILS</code> or <code>ADMIN_PASSWORD</code>. See README.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {cfg.google && <a href="/api/auth/google" className="btn btn-primary w-full justify-center">Continue with Google</a>}
            {cfg.password && (
              <ActionForm action={passwordLogin} submit="Sign in">
                <Field label="Organizer password"><input name="password" type="password" required autoComplete="current-password" className="field" /></Field>
              </ActionForm>
            )}
            {!cfg.google && !cfg.password && <p className="text-sm text-g-yellow">No sign-in method configured.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
