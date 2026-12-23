import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminBadge,
  AdminEmpty,
  AdminPagination,
  AdminSearchBar,
  AdminStat,
} from "@/components/admin/list-ui";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { OrderSelectBox, OrdersBulkBar } from "@/components/admin/orders-bulk-bar";
import { customerWhatsappMessage } from "@/lib/order-messages";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminOrders, parseOrderStatusFilter } from "@/lib/admin-orders";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { ORDER_STATUSES, fulfillmentState, nextOrderAction, orderCode, paymentLabel, paymentState, statusLabel } from "@/lib/order-tracking";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  compactGhostButtonClass,
} from "@/lib/styles";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: SearchProps) {
  await requirePermission("orders:manage");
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
    ...ORDER_STATUSES.map((id) => ({
      id,
      label: id === "delivered" ? "Completed" : statusLabel(id),
      count: data.byStatus[id],
    })),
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

      <div className="mb-4 grid grid-cols-4 gap-2 sm:gap-3">
        {[
          { id: "fulfill", label: "To fulfill", value: data.fulfillCount, tone: "accent" as const },
          { id: "pending", label: "Awaiting", value: awaiting, tone: "warn" as const },
          { id: "packing", label: "Packing", value: packing, tone: "info" as const },
          { id: "shipped", label: "Shipped", value: shipped, tone: "ok" as const },
        ].map((stat) => (
          <Link key={stat.id} href={hrefFor({ status: stat.id, page: 1 })} className="block min-w-0 transition hover:-translate-y-0.5">
            <AdminStat
              label={stat.label}
              value={stat.value}
              tone={stat.value ? stat.tone : "neutral"}
              className={cn("h-full px-2.5 py-2.5 sm:px-3.5 sm:py-3", status === stat.id && "ring-2 ring-[#c9a227]/60")}
            />
          </Link>
        ))}
      </div>

      <AdminSearchBar
        action="/admin/orders"
        q={q}
        placeholder="Search email, name, phone, tracking, order code…"
        hidden={{ status: status !== "all" ? status : "" }}
      />

      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        {filters.map((filter) => {
          const active = status === filter.id;
          return (
            <Link
              key={filter.id}
              href={hrefFor({ status: filter.id, page: 1 })}
              className={cn("shrink-0", active ? adminFilterChipActiveClass : adminFilterChipClass)}
            >
              {filter.label} · {filter.count}
            </Link>
          );
        })}
      </div>

      {data.orders.length ? <OrdersBulkBar /> : null}

      <div className="space-y-3 pb-16">
        {data.orders.map((order) => {
          const wa = whatsappLink(order.phone, customerWhatsappMessage(order));
          const itemsLine = order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ");
          const payment = paymentState(order);
          const fulfillment = fulfillmentState(order.status);
          const next = nextOrderAction(order);
          return (
            <article
              key={order.id}
              className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-neutral-300 sm:p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <OrderSelectBox id={order.id} label={orderCode(order.id)} />
                <Link href={`/admin/orders/${order.id}`} className="group min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-neutral-950 group-hover:underline">#{orderCode(order.id)}</span>
                    <AdminBadge tone={payment.tone}>{payment.label}</AdminBadge>
                    <AdminBadge tone={fulfillment.tone}>{fulfillment.label}</AdminBadge>
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-neutral-800">{order.shippingName || order.email}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">{itemsLine}</p>
                </Link>
                <div className="shrink-0 text-right">
                  <p className="text-base font-bold tabular-nums text-neutral-950 sm:text-lg">{formatMoney(order.totalCents)}</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">{formatDate(order.createdAt)}</p>
                </div>
              </div>

              <p className="mt-2 truncate text-[11px] text-neutral-500">
                {[order.city && `${order.city}${order.region ? `, ${order.region}` : ""}`, order.status !== "pending" ? paymentLabel(order) : null, order.shippingCents ? `Ship ${formatMoney(order.shippingCents)}` : "Free shipping", order.trackingCode ? `${order.carrier ? `${order.carrier} ` : ""}${order.trackingCode}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {next ? (
                <p className="mt-1.5 text-xs text-neutral-700">
                  <span className="font-semibold text-[#8f7320]">Next:</span> {next.title}
                </p>
              ) : null}

              <div className="mt-3 border-t border-neutral-100 pt-3">
                <OrderStatusForm orderId={order.id} status={order.status} showRestock compact />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Link href={`/admin/orders/${order.id}`} className={compactGhostButtonClass}>
                  Open
                </Link>
                {wa ? (
                  <a href={wa} target="_blank" rel="noreferrer" className={cn(compactGhostButtonClass, "gap-1 text-emerald-700")}>
                    WhatsApp
                  </a>
                ) : null}
                {order.phone ? (
                  <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className={compactGhostButtonClass}>
                    Call
                  </a>
                ) : null}
                <a href={`mailto:${order.email}`} className={cn(compactGhostButtonClass, "max-sm:hidden")}>
                  Email
                </a>
                <Link href={`/admin/orders/${order.id}/slip`} className={compactGhostButtonClass} target="_blank">
                  Slip
                </Link>
              </div>
            </article>
          );
        })}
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

      <AdminPagination
        page={data.page}
        pages={data.pageCount}
        total={data.total}
        label="orders"
        hrefFor={(next) => hrefFor({ page: next })}
      />
    </>
  );
}
