"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createEnquiry } from "@/lib/actions/enquiries";
import { initialState } from "@/lib/action-state";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-full bg-[#1c1915] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
      {pending ? "Joining..." : "Subscribe"}
    </button>
  );
}

export function NewsletterForm() {
  const [state, action] = useActionState(createEnquiry, initialState);

  if (state.ok && state.message) {
    return <p className="text-sm font-medium text-[#9a7428]">You are on the list. New puzzles will arrive by email.</p>;
  }

  return (
    <form action={action} className="mt-6 flex flex-col gap-3 sm:flex-row" noValidate>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <input type="hidden" name="name" value="Subscriber" />
      <input type="hidden" name="subject" value="Newsletter" />
      <input type="hidden" name="message" value="Please email new puzzles and brain challenges." />
      <label className="min-w-0 flex-1">
        <span className="sr-only">Email address</span>
        <input
          type="email"
          name="email"
          required
          placeholder="Email address"
          className="w-full rounded-full border border-[#e4e7f2] bg-white px-4 py-3 text-sm text-[#172044] outline-none placeholder:text-[#8b95b2] focus:border-[#9a7428]"
        />
      </label>
      <Submit />
      {state.message ? <p className="text-sm text-rose-600 sm:basis-full">{state.message}</p> : null}
    </form>
  );
}
