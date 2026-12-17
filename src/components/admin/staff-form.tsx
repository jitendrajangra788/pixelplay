"use client";

import { useActionState } from "react";
import { CheckField, FormStatus, SelectField, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { initialState } from "@/lib/action-state";
import { createStaff, updateStaff } from "@/lib/actions/staff";
import { ADMIN_ROLES, roleLabel, type AdminRole } from "@/lib/permissions";

export function StaffForm({
  staff,
}: {
  staff?: {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    active: boolean;
  };
}) {
  const [state, action] = useActionState(staff ? updateStaff : createStaff, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action}>
      {staff ? <input type="hidden" name="id" value={staff.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard title="Staff account" description="Login email and role permissions for the admin panel." tone="accent">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField label="Name" name="name" defaultValue={staff?.name} error={errors.name} required />
              <TextField label="Email" name="email" type="email" defaultValue={staff?.email} error={errors.email} required />
            </div>
            <TextField
              label={staff ? "New password (optional)" : "Password"}
              name="password"
              type="password"
              error={errors.password}
              required={!staff}
              autoComplete="new-password"
            />
            <SelectField label="Role" name="role" defaultValue={staff?.role ?? "support"} error={errors.role}>
              {ADMIN_ROLES.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role)}
                </option>
              ))}
            </SelectField>
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Access">
            <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 [&_label]:w-full [&_label]:justify-between">
              <CheckField label="Active" name="active" defaultChecked={staff?.active ?? true} />
            </div>
            <p className="text-[11px] leading-5 text-neutral-500">Inactive staff cannot sign in to the admin panel.</p>
            <SubmitButton>{staff ? "Save staff" : "Create staff"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
