"use client";

import { useActionState, useMemo, useState } from "react";
import { Check, Crown, Eye, RotateCcw, ShieldCheck } from "lucide-react";
import { CheckField, FormStatus, SelectField, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { initialState } from "@/lib/action-state";
import { createStaff, updateStaff } from "@/lib/actions/staff";
import { adminNav } from "@/lib/constants";
import {
  ACCESS_GROUPS,
  ADMIN_ROLES,
  navPermissionFor,
  roleLabel,
  rolePermissions,
  samePermissions,
  type AdminRole,
  type Permission,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";

const ROLE_HINTS: Record<AdminRole, string> = {
  owner: "Full access to everything, always.",
  manager: "Everything except staff accounts.",
  editor: "Products, content and reports.",
  support: "Orders, customers and reports.",
};

const ALL_ACCESS: Permission[] = ACCESS_GROUPS.flatMap((group) => group.items.map((item) => item.permission));

export function StaffForm({
  staff,
}: {
  staff?: {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    active: boolean;
    permissions: Permission[];
  };
}) {
  const [state, action] = useActionState(staff ? updateStaff : createStaff, initialState);
  const errors = state.fieldErrors ?? {};
  const [role, setRole] = useState<AdminRole>(staff?.role ?? "support");
  const [picked, setPicked] = useState<Permission[]>(() => staff?.permissions ?? rolePermissions("support"));

  const isOwner = role === "owner";
  const effective = isOwner ? ALL_ACCESS : picked;
  const custom = !isOwner && !samePermissions(picked, rolePermissions(role));

  function toggle(permissions: Permission[], on: boolean) {
    setPicked((current) => {
      const next = new Set(current);
      for (const perm of permissions) {
        if (on) next.add(perm);
        else next.delete(perm);
      }
      return ALL_ACCESS.filter((perm) => next.has(perm));
    });
  }

  const preview = useMemo(
    () =>
      adminNav
        .map((group) => ({
          title: group.title,
          items: group.items.filter((item) => {
            const perm = navPermissionFor(item.href);
            return !perm || effective.includes(perm);
          }),
        }))
        .filter((group) => group.items.length > 0),
    [effective],
  );
  const countPages = (groups: ReadonlyArray<{ items: readonly unknown[] }>) => groups.reduce((sum, group) => sum + group.items.length, 0);
  const hiddenCount = countPages(adminNav) - countPages(preview);

  return (
    <form action={action}>
      {staff ? <input type="hidden" name="id" value={staff.id} /> : null}
      {!isOwner ? picked.map((perm) => <input key={perm} type="hidden" name="permissions" value={perm} />) : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard title="Staff account" description="Login details for the admin panel." tone="accent">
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
            <SelectField
              label="Role"
              name="role"
              value={role}
              onChange={(event) => {
                const next = event.target.value as AdminRole;
                setRole(next);
                setPicked(rolePermissions(next));
              }}
              hint={`${ROLE_HINTS[role]} Picking a role resets the access below to its defaults.`}
              error={errors.role}
            >
              {ADMIN_ROLES.map((item) => (
                <option key={item} value={item}>
                  {roleLabel(item)}
                </option>
              ))}
            </SelectField>
          </AdminFormCard>

          <AdminFormCard
            title="What this staff member can open"
            description="Tick only the areas they need. Everything else is hidden from their sidebar and blocked on the server."
          >
            <div className="flex flex-wrap items-center gap-2">
              {isOwner ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8d48a] bg-[#fffbeb] px-2.5 py-1 text-xs font-semibold text-[#8f7320]">
                  <Crown className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Owners always have full access
                </span>
              ) : custom ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    Custom access
                  </span>
                  <button
                    type="button"
                    onClick={() => setPicked(rolePermissions(role))}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    Reset to {roleLabel(role)} defaults
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-600">
                  {roleLabel(role)} defaults
                </span>
              )}
              {!isOwner ? (
                <span className="ml-auto flex gap-1">
                  <button
                    type="button"
                    onClick={() => toggle(ALL_ACCESS, true)}
                    className="rounded-full px-2 py-1 text-xs font-semibold text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(ALL_ACCESS, false)}
                    className="rounded-full px-2 py-1 text-xs font-semibold text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    Clear
                  </button>
                </span>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {ACCESS_GROUPS.map((group) => {
                const perms = group.items.map((item) => item.permission);
                const onCount = perms.filter((perm) => effective.includes(perm)).length;
                const all = onCount === perms.length;
                return (
                  <fieldset
                    key={group.title}
                    disabled={isOwner}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 transition",
                      onCount ? "border-[#e8d48a] bg-[#fffdf5]" : "border-neutral-200 bg-white",
                    )}
                  >
                    <legend className="sr-only">{group.title}</legend>
                    <label className="flex cursor-pointer items-center gap-2.5 border-b border-neutral-100 pb-2 text-sm font-semibold text-neutral-900 has-[:disabled]:cursor-default">
                      <input
                        type="checkbox"
                        checked={all}
                        ref={(el) => {
                          if (el) el.indeterminate = onCount > 0 && !all;
                        }}
                        onChange={(event) => toggle(perms, event.target.checked)}
                        className="h-4 w-4 rounded border-neutral-300 accent-[#c9a227]"
                      />
                      <span className="flex-1">{group.title}</span>
                      <span className="text-[11px] font-medium text-neutral-400">
                        {onCount}/{perms.length}
                      </span>
                    </label>
                    <div className="mt-1.5 grid gap-0.5">
                      {group.items.map((item) => (
                        <label
                          key={item.permission}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1 py-1.5 transition hover:bg-neutral-50 has-[:disabled]:cursor-default has-[:disabled]:hover:bg-transparent"
                        >
                          <input
                            type="checkbox"
                            checked={effective.includes(item.permission)}
                            onChange={(event) => toggle([item.permission], event.target.checked)}
                            className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300 accent-[#c9a227]"
                          />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-neutral-800">{item.label}</span>
                            <span className="block text-[11px] leading-4 text-neutral-500">{item.pages}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </AdminFormCard>
        </AdminFormMain>

        <AdminFormAside>
          <AdminFormCard title="Status">
            <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 [&_label]:w-full [&_label]:justify-between">
              <CheckField label="Active" name="active" defaultChecked={staff?.active ?? true} />
            </div>
            <p className="text-[11px] leading-5 text-neutral-500">Inactive staff cannot sign in to the admin panel.</p>
            <SubmitButton>{staff ? "Save staff" : "Create staff"}</SubmitButton>
          </AdminFormCard>

          <AdminFormCard title="Sidebar preview" description="Exactly what this person will see after signing in.">
            <div className="rounded-xl bg-[#16181e] p-2.5 text-[12px] text-white/80">
              {preview.map((group) => (
                <div key={group.title} className="mb-2 last:mb-0">
                  <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c9a227]">{group.title}</p>
                  <ul className="grid gap-0.5">
                    {group.items.map((item) => (
                      <li key={item.href} className="flex items-center gap-2 rounded-md px-1.5 py-1">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={2.5} aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="flex items-center gap-1.5 text-[11px] leading-5 text-neutral-500">
              <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {hiddenCount ? `${hiddenCount} pages hidden for this person.` : "Every page is visible."}
            </p>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
