import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminCustomers, parseCustomerSegment } from "@/lib/admin-customers";
import type { SearchProps } from "@/lib/page-types";
import { fieldClass } from "@/lib/styles";
import { firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomersPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q) ?? "";
  const segment = parseCustomerSegment(firstParam(params.segment));
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const data = await getAdminCustomers({ q, segment, page });

  const filters = [
    { id: "all", label: "All", count: data.counts.all },
    { id: "accounts", label: "Registered", count: data.counts.accounts },
    { id: "buyers", label: "Buyers", count: data.counts.buyers },
    { id: "subscribers", label: "On list", count: data.counts.subscribers },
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
        description="Search accounts, spend, tags, and linked activity. Solution unlock stubs appear here too."
      />

      <form className="flex flex-wrap gap-2">
        {segment !== "all" ? <input type="hidden" name="segment" value={segment} /> : null}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name, email, phone, tags…"
          className={`${fieldClass} min-w-[16rem] flex-1`}
        />
        <button className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-neutral-950">Search</button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = segment === filter.id;
          return (
            <Link
              key={filter.id}
              href={hrefFor({ segment: filter.id, page: 1 })}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                active ? "border-white bg-white text-neutral-950" : "border-white/15 text-muted hover:border-white/40"
              }`}
            >
              {filter.label} · {filter.count}
            </Link>
          );
        })}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Lifetime</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {data.customers.map((customer) => (
              <tr key={customer.id} className="border-b border-white/10">
                <td className="px-4 py-3">
                  <p className="text-white">{customer.name || "Unnamed"}</p>
                  <p className="mt-1 text-xs text-muted">{customer.email}</p>
                  {customer.tags ? <p className="mt-1 text-xs text-accent-soft">{customer.tags}</p> : null}
                </td>
                <td className="px-4 py-3 text-muted">{customer.orderCount}</td>
                <td className="px-4 py-3 text-muted">{formatMoney(customer.lifetimeCents)}</td>
                <td className="px-4 py-3 text-muted">
                  {customer.disabled ? "Disabled" : customer.hasAccount ? "Registered" : "Contact only"}
                  <span className="mt-1 block text-xs">Joined {formatDate(customer.createdAt)}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/customers/${customer.id}`} className="text-accent-soft">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.customers.length ? null : <p className="px-4 py-8 text-sm text-muted">No customers match these filters.</p>}
      </div>

      {data.pageCount > 1 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>
            Page {data.page} of {data.pageCount} · {data.total} customers
          </span>
          {data.page > 1 ? (
            <Link href={hrefFor({ page: data.page - 1 })} className="text-accent-soft">
              Previous
            </Link>
          ) : null}
          {data.page < data.pageCount ? (
            <Link href={hrefFor({ page: data.page + 1 })} className="text-accent-soft">
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
