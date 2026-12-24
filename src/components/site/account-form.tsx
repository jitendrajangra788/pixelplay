"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PasswordField } from "@/components/site/password-field";
import { initialState } from "@/lib/action-state";
import { loginAccount, registerAccount } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function AccountForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action] = useActionState(mode === "login" ? loginAccount : registerAccount, initialState);

  return (
    <form action={action} className="mt-6 grid gap-3">
      <input type="hidden" name="next" value={next} />
      {state.message ? (
        <p
          className={`rounded-2xl px-4 py-3 text-sm ${
            state.ok
              ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      ) : null}
      {mode === "register" ? (
        <>
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            Name
            <input name="name" required autoComplete="name" className={storeFieldClass} />
            {state.fieldErrors?.name ? <span className="text-rose-300">{state.fieldErrors.name}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            Email
            <input name="email" type="email" required autoComplete="email" className={storeFieldClass} />
            {state.fieldErrors?.email ? <span className="text-rose-300">{state.fieldErrors.email}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            Phone number
            <input name="phone" type="tel" required autoComplete="tel" className={storeFieldClass} />
            {state.fieldErrors?.phone ? <span className="text-rose-300">{state.fieldErrors.phone}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            Address
            <textarea name="address" required rows={3} className={storeFieldClass} />
            {state.fieldErrors?.address ? <span className="text-rose-300">{state.fieldErrors.address}</span> : null}
          </label>
        </>
      ) : (
        <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@email.com"
            className={storeFieldClass}
          />
          {state.fieldErrors?.email ? <span className="text-rose-300">{state.fieldErrors.email}</span> : null}
        </label>
      )}
      <div className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        <div className="flex items-center justify-between">
          <label htmlFor="account-password">Password</label>
          {mode === "login" ? (
            <Link href="/contact?topic=password" className="text-xs font-medium text-[#c9a227] hover:text-[#e8d48a] hover:underline">
              Forgot password?
            </Link>
          ) : null}
        </div>
        <PasswordField
          id="account-password"
          name="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder={mode === "login" ? "Your password" : "At least 8 characters"}
        />
        {state.fieldErrors?.password ? <span className="text-rose-300">{state.fieldErrors.password}</span> : null}
      </div>
      {mode === "register" ? (
        <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
          Confirm password
          <PasswordField name="confirm" required minLength={8} autoComplete="new-password" placeholder="Type it again" />
          {state.fieldErrors?.confirm ? <span className="text-rose-300">{state.fieldErrors.confirm}</span> : null}
        </label>
      ) : null}
      <button className={storeButtonClass}>{mode === "login" ? "Log in" : "Create account"}</button>
      {mode === "login" ? (
        <p className="text-sm text-neutral-500">
          New here?{" "}
          <Link href={`/account/register?next=${encodeURIComponent(next)}`} className="font-semibold text-[#e8d48a] underline underline-offset-2">
            Create an account
          </Link>
        </p>
      ) : (
        <p className="text-sm text-neutral-500">
          Already registered?{" "}
          <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="font-semibold text-[#e8d48a] underline underline-offset-2">
            Log in
          </Link>
        </p>
      )}
    </form>
  );
}
