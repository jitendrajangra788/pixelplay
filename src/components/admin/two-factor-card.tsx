"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { CopyButton } from "@/components/admin/copy-button";
import { FormStatus, SubmitButton, TextField } from "@/components/admin/fields";
import { initialState } from "@/lib/action-state";
import { confirmTotpSetup, disableTotp, startTotpSetup } from "@/lib/actions/auth";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";

export function TwoFactorCard({
  enabled,
  secret,
  formattedSecret,
  uri,
}: {
  enabled: boolean;
  secret: string;
  formattedSecret: string;
  uri: string;
}) {
  const [confirmState, confirmAction] = useActionState(confirmTotpSetup, initialState);
  const [disableState, disableAction] = useActionState(disableTotp, initialState);

  if (enabled) {
    return (
      <div className="grid gap-3">
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          2-step login is on
        </p>
        <p className="text-sm text-neutral-600">Every sign-in needs your password plus the 6-digit code from your authenticator app.</p>
        <form action={disableAction} className="grid gap-2.5 sm:max-w-xs">
          <FormStatus state={disableState} />
          <TextField label="Current code to turn off" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} error={disableState.fieldErrors?.code} />
          <SubmitButton>Turn off 2-step login</SubmitButton>
        </form>
      </div>
    );
  }

  if (!secret) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-neutral-600">
          Protect the admin even if your password leaks. You&apos;ll need a free app like Google Authenticator, Microsoft Authenticator or Authy.
        </p>
        <form action={startTotpSetup}>
          <button type="submit" className={buttonClass}>
            Set up 2-step login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="grid gap-3.5">
      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">
        <li>Open your authenticator app and choose <strong>Add account → Enter a setup key</strong>.</li>
        <li>
          Account: <strong>A3 IQ Puzzle Admin</strong>, key below, type <strong>Time based</strong>.
        </li>
        <li>Type the 6-digit code the app shows to finish.</li>
      </ol>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-3">
        <code className="min-w-0 flex-1 break-all font-mono text-sm font-semibold tracking-wider text-neutral-900">{formattedSecret}</code>
        <CopyButton text={secret} label="Copy key" />
        <a href={uri} className={`${compactGhostButtonClass} sm:hidden`}>
          Open in app
        </a>
      </div>
      <form action={confirmAction} className="grid gap-2.5 sm:max-w-xs">
        <FormStatus state={confirmState} />
        <TextField label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} error={confirmState.fieldErrors?.code} />
        <SubmitButton>Turn on 2-step login</SubmitButton>
      </form>
    </div>
  );
}
