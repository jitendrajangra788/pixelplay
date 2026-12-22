"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { requestRestock } from "@/lib/actions/marketing";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function RestockForm({ puzzleId, defaultEmail = "" }: { puzzleId: string; defaultEmail?: string }) {
  const [state, action] = useActionState(requestRestock, initialState);

  if (state.ok && state.message) {
    return (
      <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="grid gap-2.5">
      <input type="hidden" name="puzzleId" value={puzzleId} />
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Email me when back in stock
        <input
          name="email"
          type="email"
          required
          defaultValue={defaultEmail}
          placeholder="you@example.com"
          className={storeFieldClass}
          aria-invalid={state.fieldErrors?.email ? true : undefined}
        />
      </label>
      {state.fieldErrors?.email ? <p className="text-sm text-rose-300">{state.fieldErrors.email}</p> : null}
      <button className={`${storeButtonClass} w-fit`}>Notify me</button>
    </form>
  );
}
