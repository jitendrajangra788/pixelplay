"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { subscribeNewsletter } from "@/lib/actions/marketing";
import { cn } from "@/lib/utils";

export function NewsletterForm({
  source = "footer",
  id = "newsletter-email",
  showLabel = true,
  className = "mt-4",
}: {
  source?: string;
  id?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const [state, action] = useActionState(subscribeNewsletter, initialState);

  if (state.ok && state.message) {
    return (
      <p className={cn("rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300", className)} role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className={className}>
      <input type="hidden" name="source" value={source} />
      {showLabel ? (
        <>
          <label className="text-sm font-semibold text-[#f3eee4]" htmlFor={id}>
            Puzzle drops &amp; offers
          </label>
          <p className="mt-1 text-xs leading-5 text-[#9a9080]">New puzzles, restocks and subscriber offers. No spam.</p>
        </>
      ) : (
        <label className="sr-only" htmlFor={id}>
          Email address
        </label>
      )}
      <div className={cn("flex gap-2", showLabel ? "mt-3 max-w-sm" : "")}>
        <input
          id={id}
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d4af37]/25 bg-[#12100c] px-4 text-sm text-[#f3eee4] outline-none placeholder:text-[#8a8276] focus:border-[#c9a227]/60"
          aria-invalid={state.fieldErrors?.email ? true : undefined}
        />
        <button
          type="submit"
          className="lux-shine inline-flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-4 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
        >
          {showLabel ? "Join" : "Subscribe"}
        </button>
      </div>
      {state.fieldErrors?.email ? <p className="mt-2 text-sm text-rose-300">{state.fieldErrors.email}</p> : null}
    </form>
  );
}
