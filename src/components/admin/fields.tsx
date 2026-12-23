"use client";

import { useFormStatus } from "react-dom";
import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { buttonClass, dangerButtonClass, fieldClass, labelClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
      {message}
    </p>
  );
}

export function FormSuccess({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
      {message}
    </p>
  );
}

const fieldLabels: Record<string, string> = {
  seoTitle: "SEO title",
  seoDescription: "Meta description",
  focusKeyword: "Focus keyword",
  categoryId: "Category",
  compareAt: "Compare-at price",
  productVideoUrl: "Product video URL",
  videoUrl: "Solution video URL",
};

function fieldLabel(field: string) {
  if (fieldLabels[field]) return fieldLabels[field];
  const words = field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Prefer this over raw FormError — only shows error chrome when !ok. */
export function FormStatus({ state, className }: { state: ActionState; className?: string }) {
  if (!state.message) return null;
  if (state.ok) {
    return (
      <p className={cn("rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800", className)} role="status">
        {state.message}
      </p>
    );
  }
  return (
    <p className={cn("rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700", className)} role="alert">
      {state.message}
      {state.fieldErrors && Object.keys(state.fieldErrors).length ? (
        <>
          <span className="mt-1 block text-xs text-rose-600/90">Fix the highlighted fields below, then try again.</span>
          <span className="mt-2 block space-y-0.5 text-xs">
            {Object.entries(state.fieldErrors).map(([field, message]) => (
              <span key={field} className="block">
                • <strong className="font-semibold">{fieldLabel(field)}</strong>: {message}
              </span>
            ))}
          </span>
        </>
      ) : null}
    </p>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="mt-1 block text-sm text-rose-600">{message}</span>;
}

export function TextField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: { label: string; name: string; error?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      {label ? <span className={labelClass}>{label}</span> : null}
      <input
        name={name}
        aria-invalid={error ? true : undefined}
        className={cn(fieldClass, error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200/40" : "", className)}
        {...props}
      />
      {hint && !error ? <span className="mt-1 block text-xs text-neutral-500">{hint}</span> : null}
      <FieldError message={error} />
    </label>
  );
}

export function TextArea({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: { label: string; name: string; error?: string; hint?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      {label ? <span className={labelClass}>{label}</span> : null}
      <textarea
        name={name}
        aria-invalid={error ? true : undefined}
        className={cn(fieldClass, error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200/40" : "", className)}
        {...props}
      />
      {hint && !error ? <span className="mt-1 block text-xs text-neutral-500">{hint}</span> : null}
      <FieldError message={error} />
    </label>
  );
}

export function SelectField({
  label,
  name,
  error,
  hint,
  children,
  className,
  ...props
}: { label: string; name: string; error?: string; hint?: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <select
        name={name}
        aria-invalid={error ? true : undefined}
        className={cn(fieldClass, error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200/40" : "", className)}
        {...props}
      >
        {children}
      </select>
      {hint && !error ? <span className="mt-1 block text-xs text-neutral-500">{hint}</span> : null}
      <FieldError message={error} />
    </label>
  );
}

export function CheckField({
  label,
  name,
  defaultChecked,
  error,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  error?: string;
}) {
  return (
    <div>
      <label className={cn("flex items-center gap-2.5 text-sm font-medium text-neutral-700", error ? "text-rose-700" : "")}>
        <input type="hidden" name={name} value="false" />
        <input
          type="checkbox"
          name={name}
          value="true"
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          className="h-4 w-4 rounded border-neutral-300 accent-[#c9a227]"
        />
        {label}
      </label>
      <FieldError message={error} />
    </div>
  );
}

export function SubmitButton({
  children,
  className,
  name,
  value,
}: {
  children: React.ReactNode;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending, data } = useFormStatus();
  const active = pending && (!name || data?.get(name) === value);
  return (
    <button type="submit" name={name} value={value} className={cn(buttonClass, "w-full", className)} disabled={pending}>
      {active ? "Saving..." : children}
    </button>
  );
}

export function MobileSaveBar({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="h-20 sm:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-neutral-200 bg-white/95 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(15,23,42,0.35)] backdrop-blur sm:hidden">
        {extra}
        <SubmitButton className="py-2.5">{children}</SubmitButton>
      </div>
    </>
  );
}

export function DeleteButton({
  action,
  id,
  label = "Delete",
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  id: string;
  label?: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm("Delete this item? This cannot be undone.")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={dangerButtonClass}>
        {label}
      </button>
      {state.message && !state.ok ? <span className="mt-1 block max-w-48 text-xs text-rose-600">{state.message}</span> : null}
    </form>
  );
}
