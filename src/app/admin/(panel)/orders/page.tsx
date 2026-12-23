import type { Metadata } from "next";
import Link from "next/link";
import {
  Check,
  Clock,
  CreditCard,
  Download,
  Mail,
  MessageCircle,
  Package,
  PackageCheck,
  Phone,
  Printer,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { AdminBadge, AdminEmpty, AdminPagination } from "@/components/admin/list-ui";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { OrderSelectBox, OrdersBulkBar, OrdersSelectAll } from "@/components/admin/orders-bulk-bar";
import { customerWhatsappMessage } from "@/lib/order-messages";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminOrders, parseOrderStatusFilter } from "@/lib/admin-orders";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import {
  ORDER_STATUSES,
  fulfillmentState,
  nextOrderAction,
  normalizeStatus,
  orderCode,
  paymentLabel,
  paymentState,
  statusLabel,
} from "@/lib/order-tracking";
import { cn, firstParam, formatMoney } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Orders" };

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfIstDay(now: Date) {
  return new Date(Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS);
}

function orderWhen(date: Date, now: Date) {
  const time = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const today = startOfIstDay(now).getTime();
  if (date.getTime() >= today) return `Today, ${time}`;
  if (date.getTime() >= today - DAY_MS) return `Yesterday, ${time}`;
  const sameYear =
    date.toLocaleDateString("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" }) ===
    now.toLocaleDateString("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" });
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "Asia/Kolkata",
  });
}

const iconButtonClass =
  "grid h-8 w-8 place-items-center rounded-lg xl:h-7 xl:w-7 border border-neutral-200 bg-white text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900";

/** Shared row grid: a table row on lg+, a stacked card below. */
const rowGridClass = cn(
  "grid items-center gap-x-3 gap-y-1.5",
  "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'sel_ord_tot'_'._cus_cus'_'._pay_pay'_'._prg_prg'_'._act_con']",
  "xl:grid-cols-[2rem_minmax(7rem,1fr)_minmax(9rem,1.6fr)_5.75rem_6.75rem_6.75rem_9.5rem_7.5rem] xl:gap-x-2.5 xl:gap-y-2",
  "xl:[grid-template-areas:'sel_ord_cus_tot_pay_ful_act_con'_'._prg_prg_prg_prg_prg_prg_prg']",
);

const FULFILLMENT_FLOW = [
  { step: "paid", label: "Paid", Icon: CreditCard },
  { step: "packing", label: "Packing", Icon: Package },
  { step: "shipped", label: "Shipped", Icon: Truck },
  { step: "delivered", label: "Delivered", Icon: PackageCheck },
] as const;

function OrderProgress({ status }: { status: string }) {
  const current = normalizeStatus(status);
  if (current === "cancelled" || current === "pending") {
    const cancelled = current === "cancelled";
    const Icon = cancelled ? XCircle : Clock;
    return (
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-xl border px-3 py-2",
          cancelled ? "border-rose-200 bg-gradient-to-r from-rose-50 to-white" : "border-amber-200 bg-gradient-to-r from-amber-50 to-white",
        )}
      >
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-full text-white shadow-sm",
            cancelled ? "bg-gradient-to-br from-rose-400 to-rose-600" : "bg-gradient-to-br from-amber-400 to-amber-600",
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <p className={cn("min-w-0 text-[11px] leading-4", cancelled ? "text-rose-800" : "text-amber-900")}>
          <span className="font-semibold">{cancelled ? "Cancelled" : "Awaiting payment"}</span>
          <span className="opacity-80"> · {cancelled ? "order closed" : "fulfillment unlocks after payment"}</span>
        </p>
      </div>
    );
  }

  const done = FULFILLMENT_FLOW.findIndex(({ step }) => step === current) + 1;
  const complete = done === FULFILLMENT_FLOW.length;
  return (
    <ol
      aria-label={`Fulfillment: ${statusLabel(current)}`}
      className={cn(
        "grid grid-cols-4 rounded-xl border px-1 pb-2 pt-2.5 xl:border-0 xl:bg-none xl:p-0",
        complete ? "border-emerald-100 bg-gradient-to-r from-emerald-50/80 to-white" : "border-[#efe3b8] bg-gradient-to-r from-[#fffaf0] to-white",
      )}
    >
      {FULFILLMENT_FLOW.map(({ step, label, Icon }, index) => {
        const isDone = index < done;
        const isCurrent = index === done;
        return (
          <li key={step} className="relative flex min-w-0 flex-col items-center">
            {index > 0 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute right-1/2 top-3.5 h-[3px] w-full -translate-y-1/2 rounded-full",
                  isDone
                    ? "bg-gradient-to-r from-emerald-400 to-emerald-500"
                    : isCurrent
                      ? "bg-gradient-to-r from-emerald-400 to-[#e4c65a]"
                      : "bg-neutral-200",
                )}
              />
            ) : null}
            <span className="relative z-10 grid h-7 w-7 place-items-center">
              {isCurrent ? <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-[#e4c65a]/40" /> : null}
              <span
                className={cn(
                  "relative grid h-7 w-7 place-items-center rounded-full ring-2 ring-white",
                  isDone
                    ? "bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-[0_2px_8px_-2px_rgba(16,185,129,0.6)]"
                    : isCurrent
                      ? "bg-gradient-to-br from-[#f3d97a] via-[#d4af37] to-[#a8841f] text-white shadow-[0_2px_10px_-2px_rgba(201,162,39,0.75)]"
                      : "border border-neutral-200 bg-white text-neutral-300",
                )}
              >
                {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              </span>
            </span>
            <span
              className={cn(
                "mt-1.5 max-w-full truncate text-[10px] font-semibold tracking-wide",
                isDone ? "text-emerald-700" : isCurrent ? "text-[#8f7320]" : "text-neutral-400",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default async function OrdersPage({ searchParams }: SearchProps) {
  await requirePermission("orders:manage");
  const params = await searchParams;
  const status = parseOrderStatusFilter(firstParam(params.status));
  const q = firstParam(params.q) ?? "";
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const now = new Date();
  const todayStart = startOfIstDay(now);
  const monthStart = new Date(now.getTime() - 30 * DAY_MS);
  const paidWhere = { paidAt: { not: null }, status: { not: "cancelled" } };
  const [data, unreadPaid, today, month] = await Promise.all([
    getAdminOrders({ status, q, page }),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
    prisma.shopOrder.aggregate({ where: { createdAt: { gte: todayStart } }, _count: { _all: true } }),
    prisma.shopOrder.aggregate({
      where: { ...paidWhere, paidAt: { gte: monthStart } },
      _count: { _all: true },
      _sum: { totalCents: true, refundedCents: true },
    }),
  ]);

  const totalOrders = Object.values(data.byStatus).reduce((a, b) => a + b, 0);
  const monthRevenue = (month._sum.totalCents ?? 0) - (month._sum.refundedCents ?? 0);
  const monthPaid = month._count._all;

  const tabs = [
    { id: "all", label: "All", count: totalOrders },
    { id: "fulfill", label: "To fulfill", count: data.fulfillCount },
    { id: "open", label: "Open", count: data.openCount },
    ...ORDER_STATUSES.map((id) => ({
      id,
      label: id === "delivered" ? "Completed" : id === "pending" ? "Unpaid" : id === "paid" ? "Paid" : statusLabel(id),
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

  const kpis = [
    { label: "Orders today", value: String(today._count._all), hint: "Placed since midnight", href: hrefFor({ status: "all", q: "" }) },
    { label: "Revenue · 30 days", value: formatMoney(monthRevenue), hint: `${monthPaid} paid order${monthPaid === 1 ? "" : "s"}, net of refunds`, href: "/admin/reports" },
    { label: "Avg. order value", value: monthPaid ? formatMoney(Math.round(monthRevenue / monthPaid)) : "—", hint: "Last 30 days", href: "/admin/reports" },
    {
      label: "To fulfill",
      value: String(data.fulfillCount),
      hint: data.fulfillCount ? `${data.byStatus.packing} packing · ${data.byStatus.paid} not started` : "All caught up",
      href: hrefFor({ status: "fulfill", q: "" }),
      alert: data.fulfillCount > 0,
    },
    {
      label: "Awaiting payment",
      value: String(data.byStatus.pending),
      hint: "Checkout started, not paid",
      href: hrefFor({ status: "pending", q: "" }),
    },
  ];

  return (
    <>
      <AdminHeader
        title="Orders"
        description="Track payment and fulfillment, ship parcels, and keep customers in the loop."
        action={
          <div className="flex flex-wrap gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- CSV download route, not a page */}
            <a
              href="/api/admin/orders/export"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#f3eee4] transition hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </a>
            <Link
              href="/admin/orders?status=fulfill"
              className="inline-flex items-center rounded-full bg-[linear-gradient(180deg,#e8d48a_0%,#c9a227_100%)] px-3.5 py-2 text-xs font-semibold text-[#1c1f26]"
            >
              Fulfill orders
            </Link>
          </div>
        }
      />

      {unreadPaid > 0 && status !== "paid" && status !== "fulfill" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-3">
          <p className="text-sm text-neutral-800">
            <span className="font-semibold text-neutral-950">
              {unreadPaid} new paid order{unreadPaid === 1 ? "" : "s"}.
            </span>{" "}
            Opening an order marks its alert read.
          </p>
          <Link href="/admin/orders?status=fulfill" className="inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]">
            To fulfill →
          </Link>
        </div>
      ) : null}

      <section
        aria-label="Order summary"
        className="mb-4 flex snap-x gap-px overflow-x-auto [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-neutral-200 sm:bg-neutral-200 sm:px-0 sm:shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:grid-cols-5 [&::-webkit-scrollbar]:hidden"
      >
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="group min-w-[10.5rem] shrink-0 snap-start rounded-2xl border border-neutral-200 bg-white px-4 py-3.5 transition hover:bg-[#fffdf6] max-sm:mr-2 sm:min-w-0 sm:rounded-none sm:border-0"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
              {kpi.alert ? <span className="h-1.5 w-1.5 rounded-full bg-[#c9a227]" aria-hidden="true" /> : null}
              {kpi.label}
            </p>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-neutral-950 sm:text-2xl">{kpi.value}</p>
            <p className="mt-0.5 truncate text-[11px] text-neutral-500 group-hover:text-neutral-700">{kpi.hint}</p>
          </Link>
        ))}
      </section>

      <OrdersBulkBar toolbar={false} />

      <section className="mb-16 overflow-visible rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <nav
          aria-label="Order filters"
          className="flex gap-1 overflow-x-auto border-b border-neutral-200 px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const active = status === tab.id;
            return (
              <Link
                key={tab.id}
                href={hrefFor({ status: tab.id, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 px-2.5 py-3 text-[13px] font-medium transition",
                  active ? "text-neutral-950" : "text-neutral-500 hover:text-neutral-900",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums",
                    active ? "bg-[#1c1f26] text-[#e4c65a]" : "bg-neutral-100 text-neutral-500",
                  )}
                >
                  {tab.count}
                </span>
                {active ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#c9a227]" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>

        <form action="/admin/orders" className="flex items-center gap-2 border-b border-neutral-100 px-3 py-2.5">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-neutral-200 bg-[#fafafa] px-2.5 focus-within:border-[#c9a227] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c9a227]/15">
            <Search className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search by order #, name, email, phone or tracking"
              aria-label="Search orders"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
            />
          </label>
          <button type="submit" className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50">
            Search
          </button>
          {q ? (
            <Link href={hrefFor({ q: "", page: 1 })} className="text-xs font-medium text-neutral-500 hover:text-neutral-900 hover:underline">
              Clear
            </Link>
          ) : null}
        </form>

        {data.orders.length ? (
          <div
            className={cn(
              rowGridClass,
              "hidden border-b border-neutral-100 bg-[#fafafa] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 xl:grid xl:gap-y-0",
            )}
          >
            <div className="[grid-area:sel]">
              <OrdersSelectAll />
            </div>
            <span className="[grid-area:ord]">Order</span>
            <span className="[grid-area:cus]">Customer</span>
            <span className="text-right [grid-area:tot]">Total</span>
            <span className="[grid-area:pay]">Payment</span>
            <span className="[grid-area:ful]">Fulfillment</span>
            <span className="[grid-area:act]">Next step</span>
            <span className="sr-only [grid-area:con]">Contact</span>
          </div>
        ) : null}

        {data.orders.length ? (
          <div className="flex items-center gap-2 border-b border-neutral-100 px-4 py-2 xl:hidden">
            <OrdersSelectAll />
            <span className="text-xs font-medium text-neutral-500">Select all on this page</span>
          </div>
        ) : null}

        <ul className="divide-y divide-neutral-100">
          {data.orders.map((order) => {
            const wa = whatsappLink(order.phone, customerWhatsappMessage(order));
            const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const itemsLine = order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ");
            const payment = paymentState(order);
            const fulfillment = fulfillmentState(order.status);
            const next = nextOrderAction(order);
            const place = order.city ? `${order.city}${order.region ? `, ${order.region}` : ""}` : "";
            const detail = `/admin/orders/${order.id}`;
            const meta = [
              place,
              order.status !== "pending" && order.paymentMethod ? paymentLabel(order) : "",
              order.shippingCents ? `Ship ${formatMoney(order.shippingCents)}` : "Free shipping",
              order.trackingCode ? `${order.carrier ? `${order.carrier} ` : ""}${order.trackingCode}` : "",
            ].filter(Boolean);
            return (
              <li key={order.id} className={cn(rowGridClass, "px-4 py-3 transition hover:bg-[#fcfbf7]")}>
                <div className="self-start [grid-area:sel] xl:self-center">
                  <OrderSelectBox id={order.id} label={orderCode(order.id)} />
                </div>

                <div className="min-w-0 [grid-area:ord]">
                  <Link href={detail} className="text-sm font-semibold text-neutral-950 hover:text-[#8f7320] hover:underline">
                    #{orderCode(order.id)}
                  </Link>
                  <p className="text-[11px] text-neutral-500">{orderWhen(order.createdAt, now)}</p>
                </div>

                <div className="min-w-0 [grid-area:cus]">
                  <Link href={detail} className="block truncate text-sm font-medium text-neutral-900 hover:underline">
                    {order.shippingName || order.email}
                  </Link>
                  <p className="truncate text-[11px] text-neutral-500" title={itemsLine}>
                    {itemCount} item{itemCount === 1 ? "" : "s"} · {order.items[0]?.title ?? "—"}
                    {order.items.length > 1 ? ` +${order.items.length - 1}` : ""}
                  </p>
                </div>

                <div className="self-start text-right [grid-area:tot] xl:self-center">
                  <p className="text-sm font-semibold tabular-nums text-neutral-950">{formatMoney(order.totalCents)}</p>
                  <p className="text-[11px] text-neutral-500">{order.shippingCents ? `+${formatMoney(order.shippingCents)} ship` : "Free ship"}</p>
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-1.5 [grid-area:pay] xl:block">
                  <AdminBadge tone={payment.tone}>{payment.label}</AdminBadge>
                  <span className="xl:hidden">
                    <AdminBadge tone={fulfillment.tone}>{fulfillment.label}</AdminBadge>
                  </span>
                </div>

                <div className="hidden min-w-0 [grid-area:ful] xl:block">
                  <AdminBadge tone={fulfillment.tone}>{fulfillment.label}</AdminBadge>
                </div>

                <div className="flex min-w-0 flex-col gap-2 [grid-area:prg] xl:flex-row xl:items-center xl:gap-4">
                  {meta.length ? (
                    <p className="min-w-0 text-[11px] leading-4 text-neutral-500 xl:w-[24rem] xl:shrink-0 xl:truncate" title={meta.join(" · ")}>
                      {meta.join(" · ")}
                    </p>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <OrderProgress status={order.status} />
                  </div>
                </div>

                <div className="min-w-0 [grid-area:act]" title={next?.detail}>
                  <OrderStatusForm orderId={order.id} status={order.status} showRestock row />
                </div>

                <div className="flex items-center justify-end gap-1 [grid-area:con] xl:gap-0.5">
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer" className={cn(iconButtonClass, "text-emerald-700")} aria-label="WhatsApp customer" title="WhatsApp">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : null}
                  {order.phone ? (
                    <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className={iconButtonClass} aria-label="Call customer" title="Call">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : null}
                  <a href={`mailto:${order.email}`} className={iconButtonClass} aria-label="Email customer" title="Email">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Link href={`${detail}/slip`} target="_blank" className={iconButtonClass} aria-label="Print packing slip" title="Packing slip">
                    <Printer className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        {!data.orders.length ? (
          <div className="p-4">
            <AdminEmpty>
              {totalOrders === 0
                ? "No orders yet. Paid checkouts will show up here for packing and tracking."
                : status === "fulfill"
                  ? "Nothing to fulfill right now — paid and packing queues are clear."
                  : "No orders match these filters."}
            </AdminEmpty>
          </div>
        ) : null}

        {data.pageCount > 1 || data.total ? (
          <div className="border-t border-neutral-100 px-4 py-3">
            <AdminPagination page={data.page} pages={data.pageCount} total={data.total} label="orders" hrefFor={(next) => hrefFor({ page: next })} />
          </div>
        ) : null}
      </section>
    </>
  );
}
