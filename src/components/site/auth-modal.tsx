"use client";

import { useEffect, useId, useRef } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { initialState } from "@/lib/action-state";
import { loginAccount, registerAccount } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

type Mode = "login" | "register";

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

  const tabActive = "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]";
  const tabIdle = "text-[#9a9080] hover:text-[#e8d48a]";

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" aria-label="Close login" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[1.5rem] border border-[#d4af37]/25 bg-[#12100c] pb-[env(safe-area-inset-bottom)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] ring-1 ring-[#d4af37]/15 sm:max-h-[90dvh] sm:rounded-[1.35rem] sm:pb-0"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#d4af37]/20 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9a9080]">Account</p>
            <h2 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-[#f3eee4] sm:text-xl">
              {mode === "login" ? "Log in to add to cart" : "Create your account"}
            </h2>
            <p className="mt-0.5 text-sm text-[#9a9080]">
              {mode === "login" ? "Sign in first, then continue shopping." : "Add your details once, then checkout easily."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#9a9080] transition hover:bg-white/10 hover:text-[#e8d48a]"
            aria-label="Close"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-4 mt-3.5 grid grid-cols-2 gap-1 rounded-full border border-[#d4af37]/20 bg-[#14110e] p-1 sm:mx-5">
            <button
              type="button"
              onClick={() => onModeChange("login")}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${mode === "login" ? tabActive : tabIdle}`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onModeChange("register")}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${mode === "register" ? tabActive : tabIdle}`}
            >
              Sign up
            </button>
          </div>

          {mode === "login" ? (
            <p className="mx-4 mt-3 rounded-xl border border-[#d4af37]/15 bg-[#14110e] px-3 py-2 text-xs leading-5 text-[#b7aea0] sm:mx-5">
              <span className="font-semibold text-[#f3eee4]">Demo:</span> {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}
            </p>
          ) : null}

          <form key={mode} action={action} className="space-y-2.5 px-4 py-3.5 sm:px-5 sm:pb-5" noValidate>
            <input type="hidden" name="modal" value="1" />
            <input type="hidden" name="next" value="/" />
            {state.message && !state.ok ? (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300" role="alert">
                {state.message}
              </p>
            ) : null}
            {mode === "register" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Name</span>
                  <input name="name" autoComplete="name" required className={storeFieldClass} placeholder="Your full name" />
                  {state.fieldErrors?.name ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.name}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Email</span>
                  <input name="email" type="email" autoComplete="email" required className={storeFieldClass} placeholder="you@email.com" />
                  {state.fieldErrors?.email ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.email}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Phone number</span>
                  <input name="phone" type="tel" autoComplete="tel" required className={storeFieldClass} placeholder="+91 98765 43210" />
                  {state.fieldErrors?.phone ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.phone}</span> : null}
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Address</span>
                  <textarea name="address" required rows={2} className={storeFieldClass} placeholder="House / street, city, pincode" />
                  {state.fieldErrors?.address ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.address}</span> : null}
                </label>
              </>
            ) : (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Email</span>
                <input name="email" type="email" autoComplete="email" required defaultValue={DEMO_ACCOUNT.email} className={storeFieldClass} />
                {state.fieldErrors?.email ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.email}</span> : null}
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                defaultValue={mode === "login" ? DEMO_ACCOUNT.password : undefined}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className={storeFieldClass}
              />
              {state.fieldErrors?.password ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.password}</span> : null}
            </label>
            {mode === "register" ? (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-[#f3eee4]">Confirm password</span>
                <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={storeFieldClass} />
                {state.fieldErrors?.confirm ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.confirm}</span> : null}
              </label>
            ) : null}
            <Submit mode={mode} />
            <p className="pb-0.5 text-center text-sm text-[#9a9080]">
              {mode === "login" ? (
                <>
                  New here?{" "}
                  <button type="button" className="font-semibold text-[#e8d48a] underline underline-offset-2" onClick={() => onModeChange("register")}>
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{" "}
                  <button type="button" className="font-semibold text-[#e8d48a] underline underline-offset-2" onClick={() => onModeChange("login")}>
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
    <button type="submit" disabled={pending} className={`${storeButtonClass} w-full`}>
      {pending ? "Please wait..." : mode === "login" ? "Log in & continue" : "Sign up & continue"}
    </button>
  );
}