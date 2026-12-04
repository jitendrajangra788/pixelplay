"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { createCategory } from "@/lib/actions/categories";
import { buttonClass, fieldClass, labelClass } from "@/lib/styles";

export function QuickCategoryForm() {
  const [state, action] = useActionState(createCategory, initialState);

  return (
    <form action={action} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <input type="hidden" name="active" value="true" />
      <p className="text-sm font-semibold text-white">Quick add category</p>
      <p className="mt-1 text-xs text-muted">Name + short description. Cover is optional — a default image is used.</p>
      {state.message && !state.ok ? <p className="mt-3 text-sm text-rose-300">{state.message}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.2fr_auto]">
        <label className="block">
          <span className={labelClass}>Name</span>
          <input name="name" required minLength={2} className={fieldClass} placeholder="Brain teasers" />
        </label>
        <label className="block">
          <span className={labelClass}>Description</span>
          <input name="description" required minLength={10} className={fieldClass} placeholder="Short shelf description for the shop" />
        </label>
        <div className="flex items-end">
          <button className={`${buttonClass} w-full sm:w-auto`}>Add</button>
        </div>
      </div>
    </form>
  );
}
