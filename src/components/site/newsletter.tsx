"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { subscribeNewsletter } from "@/lib/actions/newsletter";
import { initialState } from "@/lib/action-state";

function Submit({ className }: { className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? "Joining..." : "Subscribe"}
    </button>
  );
}

export function NewsletterForm({
  variant = "default",
}: {
  variant?: "default" | "home";
}) {
  const [state, action] = useActionState(subscribeNewsletter, initialState);

  if (state.ok && state.message) {
    return (
      <p className={`text-sm font-medium ${variant === "home" ? "text-[#e8d48a]" : "text-[#9a7428]"}`}>
        {state.message}
      </p>
    );
  }

  if (variant === "home") {
    return (
      <form action={action} className="flex w-full max-w-md flex-col gap-2 sm:flex-row" noValidate>
        <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <input type="hidden" name="name" value="Subscriber" />
        <label className="min-w-0 flex-1">
          <span className="sr-only">Email address</span>
          <input
            type="email"
            name="email"
            required
            placeholder="Email address"
            aria-label="Email address"
            aria-invalid={state.fieldErrors?.email ? true : undefined}
            className="w-full rounded-full border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-[#f3eee4] outline-none placeholder:text-[#8a8276] focus:border-[#c9a227]/50"
          />
        </label>
        <Submit className="home-btn-on-dark disabled:opacity-60" />
        {state.message && !state.ok ? (
          <p className="text-sm text-rose-300 sm:basis-full" role="alert">
            {state.fieldErrors?.email || state.message}
          </p>
        ) : null}
      </form>
    );
  }

  return (
    <form action={action} className="mt-6 flex flex-col gap-3 sm:flex-row" noValidate>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <input type="hidden" name="name" value="Subscriber" />
      <label className="min-w-0 flex-1">
        <span className="sr-only">Email address</span>
        <input
          type="email"
          name="email"
          required
          placeholder="Email address"
          aria-invalid={state.fieldErrors?.email ? true : undefined}
          className="w-full rounded-full border border-[#d4af37]/25 bg-[#12100c] px-4 py-3 text-sm text-[#f3eee4] outline-none placeholder:text-[#7d766a] focus:border-[#c9a227]/60"
        />
      </label>
      <Submit className="rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-3 text-sm font-semibold text-[#1a1408] disabled:opacity-60" />
      {state.message && !state.ok ? (
        <p className="text-sm text-rose-400 sm:basis-full" role="alert">
          {state.fieldErrors?.email || state.message}
        </p>
      ) : null}
    </form>
  );
}
