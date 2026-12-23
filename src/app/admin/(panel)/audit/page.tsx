import type { Metadata } from "next";
import { AdminFilterChips, AdminPagination, AdminSearchBar } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { listAuditLogs } from "@/lib/admin-audit";
import { requirePermission } from "@/lib/auth";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: SearchProps) {
  await requirePermission("audit:view");
  const params = await searchParams;
  const q = firstParam(params.q) ?? "";
  const action = firstParam(params.action) ?? "";
  const entityType = firstParam(params.entityType) ?? "";
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const data = await listAuditLogs({ q, action, entityType, page });

  function hrefFor(next: { q?: string; action?: string; entityType?: string; page?: number }) {
    const sp = new URLSearchParams();
    const nextQ = next.q ?? q;
    const nextAction = next.action ?? action;
    const nextEntity = next.entityType ?? entityType;
    const nextPage = next.page ?? 1;
    if (nextQ) sp.set("q", nextQ);
    if (nextAction) sp.set("action", nextAction);
    if (nextEntity) sp.set("entityType", nextEntity);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/audit?${qs}` : "/admin/audit";
  }

  return (
    <>
      <AdminHeader title="Audit log" description="Staff changes to settings, orders, catalog & accounts." />

      <AdminSearchBar action="/admin/audit" q={q} placeholder="Search actor, action, entity…" hidden={{ action, entityType }} />

      {data.entityTypes.length ? (
        <AdminFilterChips
          pathname="/admin/audit"
          param="entityType"
          active={entityType || "all"}
          q={q}
          extra={{ action }}
          items={[{ id: "all", label: "All entities" }, ...data.entityTypes.map((type) => ({ id: type, label: type }))]}
        />
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="border-b border-neutral-100 bg-[#fafafa] text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted">
                  No audit events yet. Staff and settings changes will appear here.
                </td>
              </tr>
            ) : (
              data.rows.map((row) => (
                <tr key={row.id} className="border-b border-neutral-100 align-top transition-colors last:border-0 hover:bg-[#fcfbf7]">
                  <td className="px-4 py-3 text-muted">{formatDate(row.createdAt)}</td>
                  <td className="px-4 py-3">{row.actorEmail || "—"}</td>
                  <td className="px-4 py-3 font-medium text-neutral-950">{row.action}</td>
                  <td className="px-4 py-3 text-muted">
                    {row.entityType}
                    {row.entityId ? <span className="mt-0.5 block font-mono text-[11px] text-neutral-400">{row.entityId}</span> : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      <AdminPagination
        page={data.page}
        pages={data.pages}
        total={data.total}
        label="events"
        hrefFor={(next) => hrefFor({ page: next, q, action, entityType })}
      />
    </>
  );
}
