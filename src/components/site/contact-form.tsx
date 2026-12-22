"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createEnquiry } from "@/lib/actions/enquiries";
import { initialState } from "@/lib/action-state";
import { storeFieldClass } from "@/lib/styles";

const topics = ["Order help", "Product question", "Bulk / gifting", "Something else"] as const;

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="lux-shine inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f0d56a] to-[#c9a227] px-6 text-sm font-bold text-[#1a1408] shadow-[0_14px_30px_-14px_rgba(212,175,55,0.8)] transition hover:brightness-110 disabled:opacity-70"
    >
      {pending ? "Sending…" : "Send message"}
      {pending ? null : <span aria-hidden="true">→</span>}
    </button>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-[#d7cfc2]">
        {label}
        {hint ? <span className="text-xs font-normal text-[#8a8276]">{hint}</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1 block text-sm text-rose-400">{error}</span> : null}
    </label>
  );
}

export function ContactForm({ whatsappHref }: { whatsappHref?: string | null }) {
  const [state, action] = useActionState(createEnquiry, initialState);
  const [topic, setTopic] = useState<(typeof topics)[number]>(topics[0]);
  const [orderNo, setOrderNo] = useState("");
  const errors = state.fieldErrors ?? {};
  const subject = `${topic}${orderNo.trim() ? ` · Order ${orderNo.trim()}` : ""}`;

  if (state.ok && state.message) {
    return (
      <div className="flex flex-col items-center px-2 py-8 text-center" role="status">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="mt-5 font-[family-name:var(--font-syne)] text-2xl font-bold text-[#f3eee4]">Message received!</h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-[#9a9080]">
          {state.message} We usually reply within one business day.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center rounded-xl bg-[#25d366] px-5 text-sm font-semibold text-[#06260f] transition hover:brightness-110"
            >
              Need it faster? WhatsApp us
            </a>
          ) : null}
          <Link
            href="/puzzles"
            className="inline-flex h-11 items-center rounded-xl border border-[#D4AF37]/40 px-5 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#D4AF37]/10"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && !state.ok ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
          {state.message}
          {Object.keys(errors).length ? (
            <span className="mt-1 block text-xs text-rose-400/90">Fix the highlighted fields below, then try again.</span>
          ) : null}
        </p>
      ) : null}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-[#d7cfc2]">What can we help with?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {topics.map((item) => (
            <label key={item} className="cursor-pointer">
              <input
                type="radio"
                name="topic"
                value={item}
                checked={topic === item}
                onChange={() => setTopic(item)}
                className="peer sr-only"
              />
              <span className="flex h-11 items-center justify-center rounded-xl border border-[#D4AF37]/20 bg-[#0f0e0c] px-2 text-center text-xs font-semibold text-[#bdb7aa] transition peer-checked:border-[#D4AF37] peer-checked:bg-[#D4AF37]/12 peer-checked:text-[#f0d56a] peer-focus-visible:ring-2 peer-focus-visible:ring-[#D4AF37] hover:border-[#D4AF37]/50 sm:text-[0.8rem]">
                {item}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          <input name="name" autoComplete="name" placeholder="Your full name" className={storeFieldClass} required />
        </Field>
        <Field label="Email" error={errors.email}>
          <input name="email" type="email" autoComplete="email" placeholder="you@example.com" className={storeFieldClass} required />
        </Field>
        <Field label="Phone" hint="Optional" error={errors.phone}>
          <input name="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" className={storeFieldClass} />
        </Field>
        {topic === "Order help" ? (
          <Field label="Order number" hint="Optional">
            <input
              value={orderNo}
              onChange={(event) => setOrderNo(event.target.value.slice(0, 20))}
              placeholder="e.g. EFJ8W956"
              className={`${storeFieldClass} uppercase`}
            />
          </Field>
        ) : null}
      </div>

      <Field label="Message" error={errors.message}>
        <textarea
          name="message"
          rows={5}
          placeholder="Tell us what you need — the more detail, the faster we can help."
          className={storeFieldClass}
          required
        />
      </Field>

      <input type="hidden" name="subject" value={topic === "Order help" ? subject : topic} />
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Submit />
      <p className="text-center text-xs text-[#8a8276]">We reply within one business day. Your details are only used to answer you.</p>
    </form>
  );
}
