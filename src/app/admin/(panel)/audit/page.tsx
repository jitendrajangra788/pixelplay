import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/shell";
import { listAuditLogs } from "@/lib/admin-audit";
import { requirePermission } from "@/lib/auth";
import type { SearchProps } from "@/lib/page-types";
import { fieldClass, ghostButtonClass } from "@/lib/styles";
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
      <AdminHeader title="Audit log" description="Append-only record of staff changes to settings, orders, catalog, and accounts." />

      <form className="flex flex-wrap gap-2">
        {action ? <input type="hidden" name="action" value={action} /> : null}
        {entityType ? <input type="hidden" name="entityType" value={entityType} /> : null}
        <input name="q" defaultValue={q} placeholder="Search actor, action, entity…" className={`${fieldClass} min-w-[16rem] flex-1`} />
        <button className={ghostButtonClass}>Search</button>
      </form>

      {data.entityTypes.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={hrefFor({ entityType: "", page: 1 })}
            className={`rounded-full border px-3 py-1.5 text-xs ${!entityType ? "border-[#c9a227] bg-[#c9a227]/12 font-medium text-[#8f7320]" : "border-neutral-300 text-neutral-600 hover:border-[#c9a227] hover:text-[#8f7320]"}`}
          >
            All entities
          </Link>
          {data.entityTypes.map((type) => (
            <Link
              key={type}
              href={hrefFor({ entityType: type, page: 1 })}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                entityType === type ? "border-[#c9a227] bg-[#c9a227]/12 font-medium text-[#8f7320]" : "border-neutral-300 text-neutral-600 hover:border-[#c9a227] hover:text-[#8f7320]"
              }`}
            >
              {type}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-muted">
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
                <tr key={row.id} className="border-b border-neutral-100 align-top last:border-0">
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

      {data.pages > 1 ? (
        <div className="mt-4 flex gap-2">
          {page > 1 ? (
            <Link href={hrefFor({ page: page - 1 })} className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 hover:border-[#c9a227]">
              Previous
            </Link>
          ) : null}
          <span className="px-2 py-1.5 text-sm text-muted">
            Page {data.page} of {data.pages} · {data.total} events
          </span>
          {page < data.pages ? (
            <Link href={hrefFor({ page: page + 1 })} className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 hover:border-[#c9a227]">
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
