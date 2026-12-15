import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminBadge,
  AdminEmpty,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminOrders, parseOrderStatusFilter } from "@/lib/admin-orders";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { ORDER_STATUSES, orderCode, paymentLabel, statusLabel } from "@/lib/order-tracking";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  compactGhostButtonClass,
  ghostButtonClass,
} from "@/lib/styles";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

function statusTone(status: string): "neutral" | "ok" | "warn" | "danger" | "info" | "accent" {
  if (status === "delivered") return "ok";
  if (status === "cancelled") return "danger";
  if (status === "pending") return "warn";
  if (status === "shipped" || status === "packing") return "info";
  if (status === "paid") return "accent";
  return "neutral";
}

export default async function OrdersPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const status = parseOrderStatusFilter(firstParam(params.status));
  const q = firstParam(params.q) ?? "";
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const [data, unreadPaid] = await Promise.all([
    getAdminOrders({ status, q, page }),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
  ]);

  const totalOrders = Object.values(data.byStatus).reduce((a, b) => a + b, 0);
  const awaiting = data.byStatus.pending ?? 0;
  const packing = data.byStatus.packing ?? 0;
  const shipped = data.byStatus.shipped ?? 0;

  const filters = [
    { id: "fulfill", label: "To fulfill", count: data.fulfillCount },
    { id: "open", label: "Open", count: data.openCount },
    { id: "all", label: "All", count: totalOrders },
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

      {unreadPaid > 0 && status !== "paid" && status !== "fulfill" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-3">
          <p className="text-sm text-neutral-800">
            <span className="font-semibold text-neutral-950">{unreadPaid} unread paid alert{unreadPaid === 1 ? "" : "s"}.</span>{" "}
            Opening an order marks its alert read.
          </p>
          <Link
            href="/admin/orders?status=fulfill"
            className="inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]"
          >
            To fulfill →
          </Link>
        </div>
      ) : null}

      <AdminStatGrid cols={5}>
        <AdminStat label="Orders" value={totalOrders} />
        <AdminStat label="To fulfill" value={data.fulfillCount} tone={data.fulfillCount ? "accent" : "neutral"} />
        <AdminStat label="Awaiting pay" value={awaiting} tone={awaiting ? "warn" : "neutral"} />
        <AdminStat label="Packing" value={packing} tone={packing ? "info" : "neutral"} />
        <AdminStat label="Shipped" value={shipped} tone="ok" className="col-span-2 sm:col-span-1" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/orders"
        q={q}
        placeholder="Search email, name, phone, tracking, order code…"
        hidden={{ status: status !== "all" ? status : "" }}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = status === filter.id;
          return (
            <Link
              key={filter.id}
              href={hrefFor({ status: filter.id, page: 1 })}
              className={cn(active ? adminFilterChipActiveClass : adminFilterChipClass)}
            >
              {filter.label} · {filter.count}
            </Link>
          );
        })}
      </div>

      <div className="space-y-3">
        {data.orders.map((order) => (
          <article key={order.id} className="rounded-xl border border-neutral-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/orders/${order.id}`} className="text-base font-semibold text-neutral-950 hover:underline">
                    {orderCode(order.id)}
                  </Link>
                  <AdminBadge tone={statusTone(order.status)}>{statusLabel(order.status)}</AdminBadge>
                </div>
                <p className="mt-1 text-sm text-neutral-700">{order.shippingName || order.email}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {order.email} · {order.city}, {order.region}
                  {order.trackingCode ? ` · ${order.trackingCode}` : ""}
                  {order.carrier ? ` · ${order.carrier}` : ""}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-lg font-semibold tabular-nums text-neutral-950">{formatMoney(order.totalCents)}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  Ship {order.shippingCents ? formatMoney(order.shippingCents) : "Free"}
                  {order.status !== "pending" ? ` · ${paymentLabel(order)}` : ""} · {formatDate(order.createdAt)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
                  <Link href={`/admin/orders/${order.id}`} className={compactGhostButtonClass}>
                    Open
                  </Link>
                  <Link href={`/admin/orders/${order.id}/slip`} className={compactGhostButtonClass} target="_blank">
                    Packing slip
                  </Link>
                </div>
              </div>
            </div>
            <div className="mt-3 border-t border-neutral-100 pt-3">
              <OrderStatusForm orderId={order.id} status={order.status} showRestock />
            </div>
          </article>
        ))}
        {!data.orders.length ? (
          <AdminEmpty>
            {totalOrders === 0
              ? "No orders yet. Paid checkouts will show up here for packing and tracking."
              : status === "fulfill"
                ? "Nothing to fulfill right now — paid and packing queues are clear."
                : "No orders match these filters."}
          </AdminEmpty>
        ) : null}
      </div>

      {data.pageCount > 1 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-neutral-500">
          <span>
            Page {data.page} of {data.pageCount} · {data.total} orders
          </span>
          {data.page > 1 ? (
            <Link href={hrefFor({ page: data.page - 1 })} className={ghostButtonClass}>
              Previous
            </Link>
          ) : null}
          {data.page < data.pageCount ? (
            <Link href={hrefFor({ page: data.page + 1 })} className={ghostButtonClass}>
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
