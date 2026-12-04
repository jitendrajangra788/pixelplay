"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { loginAccount, registerAccount } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function AccountForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action] = useActionState(mode === "login" ? loginAccount : registerAccount, initialState);

  return (
    <form action={action} className="mt-6 grid gap-3">
      <input type="hidden" name="next" value={next} />
      {state.message ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.message}</p> : null}
      {mode === "register" ? (
        <>
          <label className="grid gap-1 text-sm font-medium text-black">
            Name
            <input name="name" required autoComplete="name" className={storeFieldClass} />
            {state.fieldErrors?.name ? <span className="text-rose-600">{state.fieldErrors.name}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-black">
            Email
            <input name="email" type="email" required autoComplete="email" className={storeFieldClass} />
            {state.fieldErrors?.email ? <span className="text-rose-600">{state.fieldErrors.email}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-black">
            Phone number
            <input name="phone" type="tel" required autoComplete="tel" className={storeFieldClass} />
            {state.fieldErrors?.phone ? <span className="text-rose-600">{state.fieldErrors.phone}</span> : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-black">
            Address
            <textarea name="address" required rows={3} className={storeFieldClass} />
            {state.fieldErrors?.address ? <span className="text-rose-600">{state.fieldErrors.address}</span> : null}
          </label>
        </>
      ) : (
        <label className="grid gap-1 text-sm font-medium text-black">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue="demo@a3iq.gg"
            className={storeFieldClass}
          />
          {state.fieldErrors?.email ? <span className="text-rose-600">{state.fieldErrors.email}</span> : null}
        </label>
      )}
      <label className="grid gap-1 text-sm font-medium text-black">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          defaultValue={mode === "login" ? "Demo@12345" : undefined}
          className={storeFieldClass}
        />
        {state.fieldErrors?.password ? <span className="text-rose-600">{state.fieldErrors.password}</span> : null}
      </label>
      {mode === "register" ? (
        <label className="grid gap-1 text-sm font-medium text-black">
          Confirm password
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={storeFieldClass} />
          {state.fieldErrors?.confirm ? <span className="text-rose-600">{state.fieldErrors.confirm}</span> : null}
        </label>
      ) : null}
      <button className={storeButtonClass}>{mode === "login" ? "Log in" : "Create account"}</button>
      {mode === "login" ? (
        <p className="text-sm text-neutral-500">
          New here?{" "}
          <Link href={`/account/register?next=${encodeURIComponent(next)}`} className="font-semibold text-black underline underline-offset-2">
            Create an account
          </Link>
        </p>
      ) : (
        <p className="text-sm text-neutral-500">
          Already registered?{" "}
          <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="font-semibold text-black underline underline-offset-2">
            Log in
          </Link>
        </p>
      )}
    </form>
  );
}
