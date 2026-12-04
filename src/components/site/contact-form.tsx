"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createEnquiry } from "@/lib/actions/enquiries";
import { initialState } from "@/lib/action-state";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="inline-flex w-full items-center justify-center rounded-full bg-black px-5 py-3 text-sm font-semibold text-[#fff] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={pending}
    >
      {pending ? "Sending..." : "Send message"}
    </button>
  );
}

export function ContactForm() {
  const [state, action] = useActionState(createEnquiry, initialState);
  const errors = state.fieldErrors ?? {};

  if (state.ok && state.message) {
    return (
      <div className="rounded-2xl bg-neutral-100 p-8" role="status">
        <h2 className="text-2xl font-semibold text-black">Message received</h2>
        <p className="mt-3 leading-7 text-neutral-500">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-2xl bg-neutral-100 p-6 sm:p-8" noValidate>
      {state.message ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {state.message}
        </p>
      ) : null}
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-black">Name</span>
        <input
          name="name"
          autoComplete="name"
          className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-black outline-none transition placeholder:text-neutral-400 focus:border-black"
          required
        />
        {errors.name ? <span className="mt-1 block text-sm text-rose-600">{errors.name}</span> : null}
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-black">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-black outline-none transition placeholder:text-neutral-400 focus:border-black"
          required
        />
        {errors.email ? <span className="mt-1 block text-sm text-rose-600">{errors.email}</span> : null}
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-black">Message</span>
        <textarea
          name="message"
          rows={5}
          className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-black outline-none transition placeholder:text-neutral-400 focus:border-black"
          required
        />
        {errors.message ? <span className="mt-1 block text-sm text-rose-600">{errors.message}</span> : null}
      </label>
      <input type="hidden" name="subject" value="Website enquiry" />
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Submit />
    </form>
  );
}
