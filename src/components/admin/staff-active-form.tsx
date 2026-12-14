"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { setStaffActive } from "@/lib/actions/staff";
import { compactGhostButtonClass, dangerButtonClass } from "@/lib/styles";

export function StaffActiveForm({ id, active }: { id: string; active: boolean }) {
  const [state, action] = useActionState(setStaffActive, initialState);
  return (
    <form action={action} className="inline">
      <input type="hidden" name="id" value={id} />
      {active ? null : <input type="hidden" name="active" value="true" />}
      <button type="submit" className={active ? dangerButtonClass : compactGhostButtonClass}>
        {active ? "Deactivate" : "Activate"}
      </button>
      {state.message ? (
        <span className={`ml-2 text-xs ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</span>
      ) : null}
    </form>
  );
}
