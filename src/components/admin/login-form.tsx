"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { FormStatus, TextField } from "@/components/admin/fields";
import { login } from "@/lib/actions/auth";
import { initialState } from "@/lib/action-state";
import { buttonClass } from "@/lib/styles";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${buttonClass} w-full`} disabled={pending}>
      {pending ? "Signing in..." : "Sign in"}
    </button>
  );
}

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, action] = useActionState(login, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="w-full max-w-md space-y-4 rounded-3xl border border-neutral-200 bg-white p-8 shadow-xl">
      <img src="/brand/a3-iq-puzzles.webp" alt="A3 IQ Puzzles" className="h-24 w-24 rounded-2xl object-contain" />
      <h1 className="font-display text-3xl font-semibold text-neutral-950">Admin sign in</h1>
      <p className="text-sm text-neutral-500">Use the studio account to manage categories, media, stories, and enquiries.</p>
      <FormStatus state={state} />
      <input type="hidden" name="next" value={nextPath} />
      <TextField label="Email" name="email" type="email" autoComplete="username" required error={errors.email} />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required error={errors.password} />
      <Submit />
    </form>
  );
}
