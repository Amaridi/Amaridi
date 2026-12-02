"use client";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";

export function ActionForm({ action, children, submit = "Save", className, resetOnSuccess }: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode; submit?: string; className?: string; resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className ?? "flex flex-col gap-4"} key={resetOnSuccess && state.ok ? state.message : undefined}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton label={submit} />
        {state.message && <p role="status" className={`text-sm ${state.ok ? "text-g-green" : "text-g-red"}`}>{state.message}</p>}
      </div>
    </form>
  );
}

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn btn-primary !h-10 !px-5 text-sm disabled:opacity-60">
      {pending && <Loader2 size={15} className="animate-spin" />} {label}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-dim">{hint}</span>}
    </label>
  );
}

export function SyncButton({ action }: { action: () => Promise<ActionState> }) {
  const [state, run] = useActionState(async () => action(), {});
  return (
    <form action={run} className="flex flex-wrap items-center gap-3">
      <SubmitButton label="Sync now" />
      {state.message && <p role="status" className={`text-sm ${state.ok ? "text-g-green" : "text-g-red"}`}>{state.message}</p>}
    </form>
  );
}
