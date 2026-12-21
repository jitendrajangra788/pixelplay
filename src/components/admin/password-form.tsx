"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormStatus, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { initialState } from "@/lib/action-state";
import { changeAdminPassword } from "@/lib/actions/auth";

export function PasswordForm({ email }: { email: string }) {
  const [state, action] = useActionState(changeAdminPassword, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action}>
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Update password"
            description={`Signed in as ${email}. Enter your current password to set a new one.`}
            tone="accent"
          >
            <TextField
              label="Current password"
              name="currentPassword"
              type="password"
              error={errors.currentPassword}
              autoComplete="current-password"
              required
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField
                label="New password"
                name="newPassword"
                type="password"
                hint="At least 8 characters"
                error={errors.newPassword}
                autoComplete="new-password"
                required
              />
              <TextField
                label="Confirm new password"
                name="confirmPassword"
                type="password"
                error={errors.confirmPassword}
                autoComplete="new-password"
                required
              />
            </div>
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Security">
            <p className="text-[11px] leading-5 text-neutral-500">
              Use a strong password with letters, numbers, and symbols. Your current session stays signed in.
            </p>
            <SubmitButton>Update password</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
