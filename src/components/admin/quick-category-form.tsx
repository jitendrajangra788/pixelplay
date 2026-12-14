"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { FieldError, FormStatus } from "@/components/admin/fields";
import { initialState } from "@/lib/action-state";
import { createCategory } from "@/lib/actions/categories";
import { buttonClass, fieldClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <button className={`${buttonClass} w-full lg:w-auto`} disabled={pending}>
      {pending ? "Adding…" : "Add"}
    </button>
  );
}

export function QuickCategoryForm() {
  const [state, action] = useActionState(createCategory, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-4">
      <input type="hidden" name="active" value="true" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-neutral-950">Quick add category</p>
          <p className="mt-0.5 text-xs text-neutral-500">Name + short description. Cover optional.</p>
        </div>
      </div>
      <div className="mt-3">
        <FormStatus state={state} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-neutral-600">Name</span>
          <input
            name="name"
            required
            minLength={2}
            aria-invalid={errors.name ? true : undefined}
            className={cn(fieldClass, errors.name ? "border-rose-400" : "")}
            placeholder="Brain teasers"
          />
          <FieldError message={errors.name} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-neutral-600">Description</span>
          <input
            name="description"
            required
            minLength={10}
            aria-invalid={errors.description ? true : undefined}
            className={cn(fieldClass, errors.description ? "border-rose-400" : "")}
            placeholder="Short shelf description for the shop"
          />
          <FieldError message={errors.description} />
        </label>
        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <AddButton />
        </div>
      </div>
    </form>
  );
}
