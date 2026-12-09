import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminOrders, parseOrderStatusFilter } from "@/lib/admin-orders";
import type { SearchProps } from "@/lib/page-types";
import { ORDER_STATUSES, orderCode, paymentLabel, statusLabel } from "@/lib/order-tracking";
import { fieldClass } from "@/lib/styles";
import { firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const status = parseOrderStatusFilter(firstParam(params.status));
  const q = firstParam(params.q) ?? "";
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const data = await getAdminOrders({ status, q, page });

  const filters = [
    { id: "open", label: "Open", count: data.openCount },
    { id: "all", label: "All", count: Object.values(data.byStatus).reduce((a, b) => a + b, 0) },
    ...ORDER_STATUSES.map((id) => ({ id, label: statusLabel(id), count: data.byStatus[id] })),
  ];

  function hrefFor(next: { status?: string; q?: string; page?: number }) {
    const sp = new URLSearchParams();
    const nextStatus = next.status ?? status;
    const nextQ = next.q ?? q;
    const nextPage = next.page ?? 1;
    if (nextStatus && nextStatus !== "all") sp.set("status", nextStatus);
    if (nextQ) sp.set("q", nextQ);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  }

  return (
    <>
      <AdminHeader
        title="Orders"
        description="Search, filter, and fulfill orders. Opening an order unlocks tracking, notes, and packing slips."
      />

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <form className="flex flex-wrap gap-2">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search email, name, phone, tracking, order code…"
            className={`${fieldClass} min-w-[16rem] flex-1`}
          />
          <button className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-neutral-950">Search</button>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = status === filter.id;
          return (
            <Link
              key={filter.id}
              href={hrefFor({ status: filter.id, page: 1 })}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                active ? "border-white bg-white text-neutral-950" : "border-white/15 text-muted hover:border-white/40"
              }`}
            >
              {filter.label} · {filter.count}
            </Link>
          );
        })}
      </div>

      <ul className="mt-6 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {data.orders.map((order) => (
          <li key={order.id} className="px-4 py-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="font-medium text-white">
                  <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                    {orderCode(order.id)}
                  </Link>
                  {" · "}
                  {order.shippingName || order.email}
                </p>
                <p className="mt-1 text-muted">{order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}</p>
                <p className="mt-1 text-xs text-muted">
                  {order.email} · {order.city}, {order.region}
                  {order.trackingCode ? ` · ${order.trackingCode}` : ""}
                  {order.carrier ? ` · ${order.carrier}` : ""}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-white">{formatMoney(order.totalCents)}</p>
                <p className="mt-1 text-muted">
                  {statusLabel(order.status)}
                  {order.status !== "pending" ? ` · ${paymentLabel(order)}` : ""} · {formatDate(order.createdAt)}
                </p>
                <Link href={`/admin/orders/${order.id}`} className="mt-2 inline-block text-accent-soft">
                  Open order
                </Link>
              </div>
            </div>
            <OrderStatusForm orderId={order.id} status={order.status} showRestock />
          </li>
        ))}
      </ul>
      {data.orders.length ? null : <p className="mt-4 text-sm text-muted">No orders match these filters.</p>}

      {data.pageCount > 1 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>
            Page {data.page} of {data.pageCount} · {data.total} orders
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
