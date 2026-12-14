"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createEnquiry } from "@/lib/actions/enquiries";
import { initialState } from "@/lib/action-state";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${storeButtonClass} w-full`} disabled={pending}>
      {pending ? "Sending..." : "Send message"}
    </button>
  );
}

export function ContactForm() {
  const [state, action] = useActionState(createEnquiry, initialState);
  const errors = state.fieldErrors ?? {};

  if (state.ok && state.message) {
    return (
      <div className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-8" role="status">
        <h2 className="text-2xl font-semibold text-[#f3eee4]">Message received</h2>
        <p className="mt-3 leading-7 text-[#9a9080]">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-6 sm:space-y-5 sm:p-8" noValidate>
      {state.message && !state.ok ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
          {state.message}
          {Object.keys(errors).length ? (
            <span className="mt-1 block text-xs text-rose-400/90">Fix the highlighted fields below, then try again.</span>
          ) : null}
        </p>
      ) : null}
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-[#d7cfc2]">Name</span>
        <input name="name" autoComplete="name" className={storeFieldClass} required />
        {errors.name ? <span className="mt-1 block text-sm text-rose-400">{errors.name}</span> : null}
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-[#d7cfc2]">Email</span>
        <input name="email" type="email" autoComplete="email" className={storeFieldClass} required />
        {errors.email ? <span className="mt-1 block text-sm text-rose-400">{errors.email}</span> : null}
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-[#d7cfc2]">Message</span>
        <textarea name="message" rows={5} className={storeFieldClass} required />
        {errors.message ? <span className="mt-1 block text-sm text-rose-400">{errors.message}</span> : null}
      </label>
      <input type="hidden" name="subject" value="Website enquiry" />
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Submit />
    </form>
  );
}