"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function SolutionGate({
  action,
  slug,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  slug: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  return (
    <form action={formAction} className="mt-6 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5">
      <h2 className="font-display text-2xl text-[#f3eee4]">Enter your email to open this solution</h2>
      <p className="mt-2 text-sm text-[#9a9080]">The studio can turn this gate off for any puzzle in the admin.</p>
      {state.message ? (
        <p className={`mt-3 text-sm ${state.ok ? "text-emerald-300" : "text-rose-400"}`} role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      ) : null}
      <input type="hidden" name="slug" value={slug} />
      <label className="mt-4 block text-sm font-medium text-[#f3eee4]">
        Name
        <input name="name" className={`${storeFieldClass} mt-1`} aria-invalid={state.fieldErrors?.name ? true : undefined} />
        {state.fieldErrors?.name ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.name}</span> : null}
      </label>
      <label className="mt-3 block text-sm font-medium text-[#f3eee4]">
        Email
        <input name="email" type="email" required className={`${storeFieldClass} mt-1`} aria-invalid={state.fieldErrors?.email ? true : undefined} />
        {state.fieldErrors?.email ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.email}</span> : null}
      </label>
      <button className={`${storeButtonClass} mt-4`}>Continue</button>
    </form>
  );
}