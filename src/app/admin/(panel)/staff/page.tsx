import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminBadge,
  AdminEmpty,
  AdminListCard,
  AdminPagination,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { StaffActiveForm } from "@/components/admin/staff-active-form";
import { AdminHeader } from "@/components/admin/shell";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { ACCESS_GROUPS, ADMIN_ROLES, normalizeRole, parsePermissions, permissionsFor, roleLabel } from "@/lib/permissions";
import { adminFilterChipActiveClass, adminFilterChipClass, buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { cn, firstParam, formatDate, pageCount, parsePage, withQuery } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff" };

type StatusFilter = "all" | "active" | "inactive";
type RoleFilter = "all" | (typeof ADMIN_ROLES)[number];

function parseStatus(raw: string): StatusFilter {
  const allowed: StatusFilter[] = ["all", "active", "inactive"];
  return (allowed.includes(raw as StatusFilter) ? raw : "all") as StatusFilter;
}

function parseRole(raw: string): RoleFilter {
  if (raw === "all" || !raw) return "all";
  return (ADMIN_ROLES as readonly string[]).includes(raw) ? (raw as RoleFilter) : "all";
}

export default async function StaffPage({ searchParams }: SearchProps) {
  await requirePermission("staff:manage");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = parseStatus(firstParam(params.status) || "all");
  const role = parseRole(firstParam(params.role) || "all");
  const rows = await prisma.admin.findMany({
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      customAccess: true,
      permissions: true,
      active: true,
      totpEnabled: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const normalized = rows.map((row) => {
    const rowRole = normalizeRole(row.role);
    const access = permissionsFor({ role: rowRole, permissions: row.customAccess ? parsePermissions(row.permissions) : null });
    return {
      ...row,
      role: rowRole,
      roleLabel: roleLabel(rowRole),
      custom: row.customAccess && rowRole !== "owner",
      accessLabels:
        rowRole === "owner"
          ? ["Everything"]
          : ACCESS_GROUPS.flatMap((group) => group.items).filter((item) => access.includes(item.permission)).map((item) => item.label),
    };
  });

  const active = normalized.filter((r) => r.active);
  const inactive = normalized.filter((r) => !r.active);
  const byRole = (roleId: (typeof ADMIN_ROLES)[number]) => normalized.filter((r) => r.role === roleId).length;

  const filtered = normalized.filter((row) => {
    if (status === "active" && !row.active) return false;
    if (status === "inactive" && row.active) return false;
    if (role !== "all" && row.role !== role) return false;
    if (q) {
      const hay = `${row.name} ${row.email} ${row.roleLabel}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const pages = pageCount(filtered.length, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const paged = filtered.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);

  const searchHidden = {
    status: status === "all" ? "" : status,
    role: role === "all" ? "" : role,
  };

  function filterHref(next: { status?: StatusFilter; role?: RoleFilter }) {
    const nextStatus = next.status ?? status;
    const nextRole = next.role ?? role;
    return withQuery("/admin/staff", {
      q,
      status: nextStatus === "all" ? "" : nextStatus,
      role: nextRole === "all" ? "" : nextRole,
    });
  }

  return (
    <>
      <AdminHeader
        title="Staff"
        description="Owners, managers, editors, and support accounts for the admin panel."
        action={
          <Link href="/admin/staff/new" className={buttonClass}>
            Add staff
          </Link>
        }
      />

      <AdminStatGrid cols={5}>
        <AdminStat label="Staff" value={normalized.length} />
        <AdminStat label="Active" value={active.length} tone="ok" />
        <AdminStat label="Inactive" value={inactive.length} tone={inactive.length ? "warn" : "neutral"} />
        <AdminStat label="Owners" value={byRole("owner")} tone="accent" />
        <AdminStat label="Support" value={byRole("support")} className="col-span-2 sm:col-span-1" />
      </AdminStatGrid>

      <AdminSearchBar action="/admin/staff" q={q} placeholder="Search name or email…" hidden={searchHidden} />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {(
          [
            { id: "all" as const, label: "All", count: normalized.length },
            { id: "active" as const, label: "Active", count: active.length },
            { id: "inactive" as const, label: "Inactive", count: inactive.length },
          ] as const
        ).map((item) => (
          <Link
            key={item.id}
            href={filterHref({ status: item.id })}
            className={cn(status === item.id ? adminFilterChipActiveClass : adminFilterChipClass)}
          >
            {item.label} · {item.count}
          </Link>
        ))}
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {[
          { id: "all" as RoleFilter, label: "Any role", count: normalized.length },
          ...ADMIN_ROLES.map((id) => ({ id: id as RoleFilter, label: roleLabel(id), count: byRole(id) })),
        ].map((item) => (
          <Link
            key={item.id}
            href={filterHref({ role: item.id })}
            className={cn(role === item.id ? adminFilterChipActiveClass : adminFilterChipClass)}
          >
            {item.label} · {item.count}
          </Link>
        ))}
      </div>

      <AdminResultMeta shown={paged.length} total={filtered.length} q={q} filter={status !== "all" ? status : role !== "all" ? role : undefined} clearHref="/admin/staff" />

      <div className="space-y-3">
        {paged.map((row) => (
          <AdminListCard key={row.id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/staff/${row.id}`} className="text-base font-semibold text-neutral-950 hover:underline">
                    {row.name}
                  </Link>
                  <AdminBadge tone={row.active ? "ok" : "danger"}>{row.active ? "Active" : "Inactive"}</AdminBadge>
                  <AdminBadge tone="info">{row.roleLabel}</AdminBadge>
                  {row.custom ? <AdminBadge tone="accent">Custom access</AdminBadge> : null}
                  <AdminBadge tone={row.totpEnabled ? "ok" : "warn"}>{row.totpEnabled ? "2-step on" : "No 2-step"}</AdminBadge>
                </div>
                <p className="mt-1 text-sm text-muted">{row.email}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-neutral-500">
                  <span className="font-medium text-neutral-600">Can open:</span>
                  {row.accessLabels.length ? (
                    row.accessLabels.map((label) => (
                      <span key={label} className="rounded-md border border-neutral-200 bg-[#fafafa] px-1.5 py-0.5 text-[11px] text-neutral-700">
                        {label}
                      </span>
                    ))
                  ) : (
                    <span>Overview only</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-neutral-500">Last login {row.lastLoginAt ? formatDate(row.lastLoginAt) : "—"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link href={`/admin/staff/${row.id}`} className={compactGhostButtonClass}>
                  Edit
                </Link>
                <StaffActiveForm id={row.id} active={row.active} />
              </div>
            </div>
          </AdminListCard>
        ))}
        {!paged.length ? <AdminEmpty>No staff match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={filtered.length}
        label="staff"
        hrefFor={(next) =>
          withQuery("/admin/staff", { q, status: status === "all" ? "" : status, role: role === "all" ? "" : role }, next)
        }
      />
    </>
  );
}