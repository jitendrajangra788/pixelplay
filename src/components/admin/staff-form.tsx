"use client";

import { useActionState } from "react";
import { CheckField, FormError, SelectField, SubmitButton, TextField } from "@/components/admin/fields";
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
    <form action={action} className="grid max-w-xl gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      {staff ? <input type="hidden" name="id" value={staff.id} /> : null}
      <FormError message={state.message} />
      <TextField label="Name" name="name" defaultValue={staff?.name} error={errors.name} required />
      <TextField label="Email" name="email" type="email" defaultValue={staff?.email} error={errors.email} required />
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
      <CheckField label="Active" name="active" defaultChecked={staff?.active ?? true} />
      <SubmitButton>{staff ? "Save staff" : "Create staff"}</SubmitButton>
    </form>
  );
}
