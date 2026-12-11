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
            className="w-full rounded-full border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-[#f3eee4] outline-none placeholder:text-[#8a8276] focus:border-[#c9a227]/50"
          />
        </label>
        <Submit className="home-btn-on-dark disabled:opacity-60" />
        {state.message ? <p className="text-sm text-rose-300 sm:basis-full">{state.message}</p> : null}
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
          className="w-full rounded-full border border-[#e4e7f2] bg-white px-4 py-3 text-sm text-[#172044] outline-none placeholder:text-[#8b95b2] focus:border-[#9a7428]"
        />
      </label>
      <Submit className="rounded-full bg-[#c6a15b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" />
      {state.message ? <p className="text-sm text-rose-600 sm:basis-full">{state.message}</p> : null}
    </form>
  );
}
