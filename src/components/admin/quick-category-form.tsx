"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronRight } from "lucide-react";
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
    <form action={action} className="relative overflow-hidden rounded-2xl border border-[#e4c65a]/55 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-4">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#c9a227]" />
      <input type="hidden" name="active" value="true" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-tight text-neutral-950">Quick add category</p>
          <p className="mt-0.5 text-xs text-neutral-500">Name + short description — for a full studio, use Add category.</p>
        </div>
        <Link href="/admin/categories/new" className="inline-flex items-center gap-0.5 text-xs font-medium text-neutral-500 underline-offset-2 hover:text-neutral-800 hover:underline">
          Full form
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </Link>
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
