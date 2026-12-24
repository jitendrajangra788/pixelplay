"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { initialState } from "@/lib/action-state";
import { changePassword } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

function PasswordInput({ label, name, autoComplete, error }: { label: string; name: string; autoComplete: string; error?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
      {label}
      <span className="relative block">
        <input
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-invalid={error ? true : undefined}
          className={`${storeFieldClass} w-full pr-11`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#9a9080] transition hover:bg-white/5 hover:text-[#e8d48a]"
        >
          {visible ? <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
        </button>
      </span>
      {error ? <span className="text-rose-400">{error}</span> : null}
    </label>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form
      id="password"
      key={state.ok ? state.message : "password-form"}
      action={action}
      className="grid max-w-xl scroll-mt-28 gap-4 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#c9a227]/15 text-[#e8d48a] ring-1 ring-[#c9a227]/30">
          <KeyRound className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-[#f3eee4]">Change password</h2>
          <p className="text-xs text-[#9a9080]">At least 8 characters. You stay logged in on this device.</p>
        </div>
      </div>
      {state.message ? (
        <p
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {state.message}
        </p>
      ) : null}
      <PasswordInput label="Current password" name="current" autoComplete="current-password" error={errors.current} />
      <PasswordInput label="New password" name="password" autoComplete="new-password" error={errors.password} />
      <PasswordInput label="Confirm new password" name="confirm" autoComplete="new-password" error={errors.confirm} />
      <button disabled={pending} className={`${storeButtonClass} disabled:cursor-wait disabled:opacity-70`}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
