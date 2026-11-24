"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";

export function SolutionGate({
  action,
  slug,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  slug: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  return (
    <form action={formAction} className="mt-6 rounded-2xl border border-[#e7e9f2] bg-white p-5">
      <h2 className="font-display text-2xl text-[#172044]">Enter your email to open this solution</h2>
      <p className="mt-2 text-sm text-[#5d6b88]">The studio can turn this gate off for any puzzle in the admin.</p>
      {state.message ? <p className="mt-3 text-sm text-rose-600">{state.message}</p> : null}
      <input type="hidden" name="slug" value={slug} />
      <label className="mt-4 block text-sm font-medium text-[#172044]">
        Name
        <input name="name" className="mt-1 w-full rounded-xl border border-[#e4e7f2] px-3 py-2.5 outline-none focus:border-[#5125D5]" />
      </label>
      <label className="mt-3 block text-sm font-medium text-[#172044]">
        Email
        <input name="email" type="email" required className="mt-1 w-full rounded-xl border border-[#e4e7f2] px-3 py-2.5 outline-none focus:border-[#5125D5]" />
      </label>
      <button className="mt-4 rounded-full bg-[#5125D5] px-5 py-2.5 text-sm font-semibold text-white">Continue</button>
    </form>
  );
}
