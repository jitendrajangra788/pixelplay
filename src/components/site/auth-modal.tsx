"use client";

import { useEffect, useId, useRef } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { initialState } from "@/lib/action-state";
import { loginAccount, registerAccount } from "@/lib/actions/account";

type Mode = "login" | "register";

const fieldClass =
  "w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-black outline-none transition placeholder:text-neutral-400 focus:border-black";

const successMessages = new Set(["Welcome back.", "Account created. You can keep shopping."]);

export const DEMO_ACCOUNT = {
  email: "demo@a3iq.gg",
  password: "Demo@12345",
  name: "Demo Customer",
  phone: "+91 98765 43210",
  address: "12 Puzzle Lane, Andheri West, Mumbai 400053",
};

export function AuthModal({
  open,
  mode,
  onClose,
  onModeChange,
  onSuccess,
}: {
  open: boolean;
  mode: Mode;
  onClose: () => void;
  onModeChange: (mode: Mode) => void;
  onSuccess: () => void;
}) {
  const titleId = useId();
  const router = useRouter();
  const handledSuccess = useRef(false);
  const [loginState, loginAction] = useActionState(loginAccount, initialState);
  const [registerState, registerAction] = useActionState(registerAccount, initialState);
  const state = mode === "login" ? loginState : registerState;
  const action = mode === "login" ? loginAction : registerAction;

  useEffect(() => {
    if (!open) {
      handledSuccess.current = false;
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || handledSuccess.current || !state.ok || !state.message) return;
    if (!successMessages.has(state.message)) return;
    handledSuccess.current = true;
    onSuccess();
    router.refresh();
  }, [open, state.ok, state.message, onSuccess, router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" aria-label="Close login" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-md flex-col overflow-hidden rounded-[1.35rem] bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] ring-1 ring-black/5"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-neutral-200 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Account</p>
            <h2 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-black sm:text-xl">
              {mode === "login" ? "Log in to add to cart" : "Create your account"}
            </h2>
            <p className="mt-0.5 text-sm text-neutral-500">
              {mode === "login" ? "Sign in first, then continue shopping." : "Add your details once, then checkout easily."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
            aria-label="Close"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>
        </div>

        <div className={`min-h-0 ${mode === "register" ? "max-h-[min(70vh,32rem)] overflow-y-auto overscroll-contain" : ""}`}>
          <div className="mx-4 mt-3.5 grid grid-cols-2 gap-1 rounded-full bg-neutral-100 p-1 sm:mx-5">
            <button
              type="button"
              onClick={() => onModeChange("login")}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${mode === "login" ? "bg-black text-[#fff]" : "text-neutral-600 hover:text-black"}`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onModeChange("register")}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${mode === "register" ? "bg-black text-[#fff]" : "text-neutral-600 hover:text-black"}`}
            >
              Sign up
            </button>
          </div>

          {mode === "login" ? (
            <p className="mx-4 mt-3 rounded-xl bg-neutral-50 px-3 py-2 text-xs leading-5 text-neutral-600 sm:mx-5">
              <span className="font-semibold text-black">Demo:</span> {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}
            </p>
          ) : null}

          <form key={mode} action={action} className="space-y-2.5 px-4 py-3.5 sm:px-5 sm:pb-5" noValidate>
            <input type="hidden" name="modal" value="1" />
            <input type="hidden" name="next" value="/" />
            {state.message && !state.ok ? (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">
                {state.message}
              </p>
            ) : null}
            {mode === "register" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-black">Name</span>
                  <input name="name" autoComplete="name" required className={fieldClass} placeholder="Your full name" />
                  {state.fieldErrors?.name ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.name}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-black">Email</span>
                  <input name="email" type="email" autoComplete="email" required className={fieldClass} placeholder="you@email.com" />
                  {state.fieldErrors?.email ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.email}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-black">Phone number</span>
                  <input name="phone" type="tel" autoComplete="tel" required className={fieldClass} placeholder="+91 98765 43210" />
                  {state.fieldErrors?.phone ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.phone}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-black">Address</span>
                  <textarea name="address" required rows={2} className={fieldClass} placeholder="House / street, city, pincode" />
                  {state.fieldErrors?.address ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.address}</span> : null}
                </label>
              </>
            ) : (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-black">Email</span>
                <input name="email" type="email" autoComplete="email" required defaultValue={DEMO_ACCOUNT.email} className={fieldClass} />
                {state.fieldErrors?.email ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.email}</span> : null}
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-black">Password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                defaultValue={mode === "login" ? DEMO_ACCOUNT.password : undefined}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className={fieldClass}
              />
              {state.fieldErrors?.password ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.password}</span> : null}
            </label>
            {mode === "register" ? (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-black">Confirm password</span>
                <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
                {state.fieldErrors?.confirm ? <span className="mt-1 block text-sm text-rose-600">{state.fieldErrors.confirm}</span> : null}
              </label>
            ) : null}
            <Submit mode={mode} />
            <p className="pb-0.5 text-center text-sm text-neutral-500">
              {mode === "login" ? (
                <>
                  New here?{" "}
                  <button type="button" className="font-semibold text-black underline underline-offset-2" onClick={() => onModeChange("register")}>
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{" "}
                  <button type="button" className="font-semibold text-black underline underline-offset-2" onClick={() => onModeChange("login")}>
                    Log in
                  </button>
                </>
              )}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

function Submit({ mode }: { mode: Mode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-[#fff] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Please wait..." : mode === "login" ? "Log in & continue" : "Sign up & continue"}
    </button>
  );
}
