import type { Metadata } from "next";
import Link from "next/link";
import { StaffActiveForm } from "@/components/admin/staff-active-form";
import { AdminHeader } from "@/components/admin/shell";
import { listStaff } from "@/lib/admin-staff";
import { requirePermission } from "@/lib/auth";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage({ searchParams }: SearchProps) {
  await requirePermission("staff:manage");
  const page = Math.max(1, Number(firstParam((await searchParams).page) || "1") || 1);
  const data = await listStaff(page);

  return (
    <>
      <AdminHeader
        title="Staff"
        description="Owners, managers, editors, and support accounts for the admin panel."
        action={
          <Link href="/admin/staff/new" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-neutral-950">
            Add staff
          </Link>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last login</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.id} className="border-b border-white/5 align-top last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/admin/staff/${row.id}`} className="font-medium text-white hover:underline">
                    {row.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">{row.email}</p>
                </td>
                <td className="px-4 py-3 text-muted">{row.roleLabel}</td>
                <td className="px-4 py-3">
                  <span className={row.active ? "text-emerald-300" : "text-rose-300"}>{row.active ? "Active" : "Inactive"}</span>
                </td>
                <td className="px-4 py-3 text-muted">{row.lastLoginAt ? formatDate(row.lastLoginAt) : "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/staff/${row.id}`} className="text-xs text-accent-soft hover:underline">
                      Edit
                    </Link>
                    <StaffActiveForm id={row.id} active={row.active} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.pages > 1 ? (
        <div className="mt-4 flex gap-2">
          {page > 1 ? (
            <Link href={`/admin/staff?page=${page - 1}`} className="rounded-xl border border-white/15 px-3 py-1.5 text-sm">
              Previous
            </Link>
          ) : null}
          <span className="px-2 py-1.5 text-sm text-muted">
            Page {data.page} of {data.pages}
          </span>
          {page < data.pages ? (
            <Link href={`/admin/staff?page=${page + 1}`} className="rounded-xl border border-white/15 px-3 py-1.5 text-sm">
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
