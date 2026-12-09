"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { setStaffActive } from "@/lib/actions/staff";

export function StaffActiveForm({ id, active }: { id: string; active: boolean }) {
  const [state, action] = useActionState(setStaffActive, initialState);
  return (
    <form action={action} className="inline">
      <input type="hidden" name="id" value={id} />
      {active ? null : <input type="hidden" name="active" value="true" />}
      <button
        type="submit"
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
          active ? "border border-rose-300/40 text-rose-200 hover:bg-rose-400/10" : "border border-emerald-300/40 text-emerald-100 hover:bg-emerald-400/10"
        }`}
      >
        {active ? "Deactivate" : "Activate"}
      </button>
      {state.message && !state.ok ? <span className="ml-2 text-xs text-rose-300">{state.message}</span> : null}
    </form>
  );
}
