"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { subscribeNewsletter } from "@/lib/actions/marketing";

export function NewsletterForm() {
  const [state, action] = useActionState(subscribeNewsletter, initialState);

  if (state.ok && state.message) {
    return (
      <p className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="source" value="footer" />
      <label className="text-sm font-semibold text-[#f3eee4]" htmlFor="newsletter-email">
        Puzzle drops &amp; offers
      </label>
      <p className="mt-1 text-xs leading-5 text-[#9a9080]">New puzzles, restocks and subscriber offers. No spam.</p>
      <div className="mt-3 flex max-w-sm gap-2">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d4af37]/25 bg-[#12100c] px-4 text-sm text-[#f3eee4] outline-none placeholder:text-[#7d766a] focus:border-[#c9a227]/60"
          aria-invalid={state.fieldErrors?.email ? true : undefined}
        />
        <button
          type="submit"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-4 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
        >
          Join
        </button>
      </div>
      {state.fieldErrors?.email ? <p className="mt-2 text-sm text-rose-300">{state.fieldErrors.email}</p> : null}
    </form>
  );
}
