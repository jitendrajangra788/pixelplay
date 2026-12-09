"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { createCategory } from "@/lib/actions/categories";

export function QuickCategoryForm() {
  const [state, action] = useActionState(createCategory, initialState);

  return (
    <form action={action} className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-4">
      <input type="hidden" name="active" value="true" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-neutral-950">Quick add category</p>
          <p className="mt-0.5 text-xs text-neutral-500">Name + short description. Cover optional.</p>
        </div>
      </div>
      {state.message && !state.ok ? <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.message}</p> : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-neutral-600">Name</span>
          <input
            name="name"
            required
            minLength={2}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-950"
            placeholder="Brain teasers"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-neutral-600">Description</span>
          <input
            name="description"
            required
            minLength={10}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-950"
            placeholder="Short shelf description for the shop"
          />
        </label>
        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <button className="inline-flex w-full items-center justify-center rounded-full bg-[#1c1f26] px-4 py-2.5 text-sm font-semibold text-[#e4c65a] transition hover:bg-black lg:w-auto">
            Add
          </button>
        </div>
      </div>
    </form>
  );
}
