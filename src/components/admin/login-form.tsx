"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight } from "lucide-react";
import { FormStatus } from "@/components/admin/fields";
import { login } from "@/lib/actions/auth";
import { initialState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "group relative mt-1 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full",
        "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-3.5",
        "font-[family-name:var(--font-syne)] text-[0.8rem] font-bold uppercase tracking-[0.14em] text-[#1a1408]",
        "shadow-[0_12px_32px_-12px_rgba(228,198,90,0.65)] transition",
        "hover:brightness-110 active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
      )}
    >
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition duration-700 group-hover:translate-x-full" aria-hidden />
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#1a1408]/25 border-t-[#1a1408]" aria-hidden />
          Signing in…
        </>
      ) : (
        <>
          Sign in
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} />
        </>
      )}
    </button>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  error,
  required,
  children,
  ...inputProps
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  required?: boolean;
  children?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "children">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#6e675c]">
        {label}
      </span>
      <span className="relative block">
        <input
          name={name}
          type={type}
          autoComplete={autoComplete}
          required={required}
          {...inputProps}
          aria-invalid={error ? true : undefined}
          className={cn(
            "admin-login-input w-full rounded-xl border bg-[#1c1812] px-4 py-3 text-sm text-[#f3eee4] outline-none transition",
            "placeholder:text-[#6e675c]",
            "focus:border-[#c9a227] focus:bg-[#221e16] focus:ring-4 focus:ring-[#c9a227]/18",
            error
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200/40"
              : "border-[#3a342a] hover:border-[#c9a227]/45",
            children ? "pr-12" : "",
          )}
        />
        {children}
      </span>
      {error ? <span className="mt-1.5 block text-sm text-rose-600">{error}</span> : null}
    </label>
  );
}

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, action] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const errors = state.fieldErrors ?? {};
  const needsCode = Boolean(errors.code);

  return (
    <form
      action={action}
      className="rounded-[1.75rem] border border-[#e4c65a]/25 bg-[#16130f]/95 p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8"
    >
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#e4c65a]/12 pb-4">
        <div>
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold uppercase tracking-[0.12em] text-[#e8d48a]">
            Studio access
          </p>
          <p className="mt-1 text-xs leading-5 text-[#9a9080]">Staff email and password</p>
        </div>
        <span className="rounded-full border border-[#e4c65a]/30 bg-[#e4c65a]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e4c65a]">
          Secure
        </span>
      </div>

      <FormStatus state={state} className="mb-4" />
      <input type="hidden" name="next" value={nextPath} />

      <div className="space-y-4">
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          required
          error={errors.email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          error={errors.password}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        >
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-[#c9a227] transition hover:bg-[#e4c65a]/15 hover:text-[#f3eee4]"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </Field>
        {needsCode ? (
          <Field
            key="code"
            label="Authenticator code"
            name="code"
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9 ]*"
            maxLength={7}
            placeholder="123 456"
            autoFocus
            required
            error={errors.code}
          />
        ) : null}
      <Submit />
      </div>

      <p className="mt-5 text-center text-[11px] leading-5 text-[#6e675c]">
        Authorized staff only. Sessions stay on this device until you sign out.
      </p>
    </form>
  );
}
