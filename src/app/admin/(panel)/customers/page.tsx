import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminBadge,
  AdminEmpty,
  AdminPagination,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { AT_RISK_DAYS, getAdminCustomers, parseCustomerSegment, VIP_SPEND_CENTS } from "@/lib/admin-customers";
import type { SearchProps } from "@/lib/page-types";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  buttonClass,
  compactGhostButtonClass,
} from "@/lib/styles";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomersPage({ searchParams }: SearchProps) {
  await requirePermission("customers:manage");
  const params = await searchParams;
  const q = firstParam(params.q) ?? "";
  const segment = parseCustomerSegment(firstParam(params.segment));
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const data = await getAdminCustomers({ q, segment, page });

  const filters = [
    { id: "all", label: "All", count: data.counts.all },
    { id: "buyers", label: "Buyers", count: data.counts.buyers },
    { id: "vip", label: "VIP", count: data.counts.vip },
    { id: "repeat", label: "Repeat", count: data.counts.repeat },
    { id: "at-risk", label: "At risk", count: data.counts["at-risk"] },
    { id: "no-order", label: "No orders", count: data.counts["no-order"] },
    { id: "accounts", label: "Registered", count: data.counts.accounts },
    { id: "disabled", label: "Disabled", count: data.counts.disabled },
  ] as const;

  function hrefFor(next: { segment?: string; q?: string; page?: number }) {
    const sp = new URLSearchParams();
    const nextSegment = next.segment ?? segment;
    const nextQ = next.q ?? q;
    const nextPage = next.page ?? 1;
    if (nextSegment && nextSegment !== "all") sp.set("segment", nextSegment);
    if (nextQ) sp.set("q", nextQ);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/customers?${qs}` : "/admin/customers";
  }

  return (
    <>
      <AdminHeader
        title="Customers"
        description={`Segments update automatically — VIP spent ${formatMoney(VIP_SPEND_CENTS)}+, At risk = no order in ${AT_RISK_DAYS} days.`}
        action={
          <Link href={`/admin/customers/campaign${segment !== "all" ? `?segment=${segment}` : ""}`} className={buttonClass}>
            Email a segment
          </Link>
        }
      />

      <AdminStatGrid cols={4}>
        <AdminStat label="Customers" value={data.counts.all} />
        <AdminStat label="Buyers" value={data.counts.buyers} tone="accent" />
        <AdminStat label="VIP" value={data.counts.vip} tone="ok" />
        <AdminStat label="At risk" value={data.counts["at-risk"]} tone={data.counts["at-risk"] ? "warn" : "neutral"} />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/customers"
        q={q}
        placeholder="Search name, email, phone, tags…"
        hidden={{ segment: segment !== "all" ? segment : "" }}
      />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {filters.map((filter) => {
          const active = segment === filter.id;
          return (
            <Link
              key={filter.id}
              href={hrefFor({ segment: filter.id, page: 1 })}
              className={cn(active ? adminFilterChipActiveClass : adminFilterChipClass)}
            >
              {filter.label} · {filter.count}
            </Link>
          );
        })}
      </div>

      <div className="space-y-3">
        {data.customers.map((customer) => (
          <article key={customer.id} className="rounded-xl border border-neutral-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-neutral-950">{customer.name || "Unnamed"}</h3>
                  {customer.disabled ? (
                    <AdminBadge tone="danger">Disabled</AdminBadge>
                  ) : customer.hasAccount ? (
                    <AdminBadge tone="ok">Registered</AdminBadge>
                  ) : (
                    <AdminBadge>Contact only</AdminBadge>
                  )}
                  {customer.segment.id !== "no-order" ? (
                    <AdminBadge tone={customer.segment.tone}>{customer.segment.label}</AdminBadge>
                  ) : null}
                </div>
                <p className="mt-1 truncate text-sm text-neutral-600">{customer.email}</p>
                {customer.tags ? <p className="mt-1 text-xs text-[#9a7b1f]">{customer.tags}</p> : null}
                <p className="mt-2 text-xs text-neutral-500">
                  Joined {formatDate(customer.createdAt)}
                  {customer.lastOrderAt ? ` · Last order ${formatDate(customer.lastOrderAt)}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-4 sm:flex-col sm:items-end">
                <div className="text-sm">
                  <p className="tabular-nums text-neutral-900">
                    <span className="font-semibold">{customer.orderCount}</span>
                    <span className="text-neutral-500"> orders</span>
                  </p>
                  <p className="mt-0.5 font-semibold tabular-nums text-neutral-950">{formatMoney(customer.lifetimeCents)}</p>
                </div>
                <Link href={`/admin/customers/${customer.id}`} className={compactGhostButtonClass}>
                  Open
                </Link>
              </div>
            </div>
          </article>
        ))}
        {!data.customers.length ? <AdminEmpty>No customers match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={data.page}
        pages={data.pageCount}
        total={data.total}
        label="customers"
        hrefFor={(next) => hrefFor({ page: next })}
      />
    </>
  );
}
