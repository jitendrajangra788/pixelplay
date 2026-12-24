import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, MessageCircle, PackageCheck } from "lucide-react";
import { AdminPagination } from "@/components/admin/list-ui";
import { OrderSelectBox, OrdersBulkBar, OrdersSelectAll } from "@/components/admin/orders-bulk-bar";
import {
  CopyButton,
  OrderNextStepButton,
  OrderRowMenu,
  OrdersStatCards,
  OrdersToolbar,
  type OrderStatCard,
} from "@/components/admin/orders-list-controls";
import { customerWhatsappMessage } from "@/lib/order-messages";
import { OrdersSkeleton } from "@/components/admin/orders-skeleton";
import { AdminHeader } from "@/components/admin/shell";
import {
  getAdminOrderCounts,
  getAdminOrders,
  parseIsoDay,
  parseOrderPaymentFilter,
  parseOrderStatusFilter,
  parseOrderTab,
  type OrderTab,
} from "@/lib/admin-orders";
import { prisma } from "@/lib/db";
import { formatRelativeDateTime, formatShortDate, pluralize, titleCase } from "@/lib/format";
import type { SearchProps } from "@/lib/page-types";
import { normalizeStatus, orderCode, paymentMethodName } from "@/lib/order-tracking";
import { getRazorpayConfig } from "@/lib/razorpay";
import { cn, firstParam, formatMoney } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Orders" };

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfIstDay(now: Date) {
  return new Date(Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS);
}

const TABS: { id: OrderTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs", label: "Needs action" },
  { id: "progress", label: "In progress" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

type ListParams = { tab: OrderTab; q: string; status: string; payment: string; from: string; to: string };

function ordersHref(params: Partial<ListParams> & { page?: number }) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" ? Number(value) > 1 : value && !(key === "tab" && value === "all")) sp.set(key, String(value));
  }
  const qs = sp.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

/** Rows are a 7-column table from sm up and a stacked card on phones. */
const rowGridClass = cn(
  "grid items-center gap-x-3 gap-y-2",
  "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'sel_ord_tot'_'._cus_cus'_'._sta_sta'_'._nxt_more']",
  "sm:min-w-[52.5rem] sm:grid-cols-[1.75rem_minmax(8rem,1fr)_minmax(9rem,1.35fr)_7rem_minmax(9rem,1fr)_minmax(10rem,1.2fr)_2.25rem] sm:gap-x-3 sm:gap-y-0",
  "sm:[grid-template-areas:'sel_ord_cus_tot_sta_nxt_more']",
  "xl:min-w-[59.25rem] xl:grid-cols-[1.75rem_minmax(8rem,1fr)_minmax(8.25rem,1.35fr)_7rem_minmax(8.25rem,1fr)_minmax(9.5rem,1.2fr)_10rem] xl:gap-x-2.5",
);

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227] focus-visible:ring-offset-2";

export default async function OrdersPage({ searchParams }: SearchProps) {
  await requirePermission("orders:manage");
  const params = await searchParams;
  const statusFilter = parseOrderStatusFilter(firstParam(params.status));
  const list: ListParams = {
    tab: parseOrderTab(firstParam(params.tab)),
    q: (firstParam(params.q) ?? "").trim(),
    status: statusFilter === "all" ? "" : statusFilter,
    payment: parseOrderPaymentFilter(firstParam(params.payment)),
    from: parseIsoDay(firstParam(params.from)),
    to: parseIsoDay(firstParam(params.to)),
  };
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const now = new Date();

  const [counts, unreadPaid, todayCount, razorpay] = await Promise.all([
    getAdminOrderCounts(),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
    prisma.shopOrder.count({ where: { createdAt: { gte: startOfIstDay(now) } } }),
    getRazorpayConfig(),
  ]);
  const { tabCounts, byStatus } = counts;

  const cards: OrderStatCard[] = [
    { tab: "all", value: todayCount, label: "Placed since midnight", icon: "today" },
    tabCounts.needs
      ? { tab: "needs", value: tabCounts.needs, label: "Need action", tone: "warn", icon: "needs" }
      : { tab: "needs", value: 0, label: "All caught up", tone: "ok", caughtUp: true, icon: "needs" },
    { tab: "progress", value: tabCounts.progress, label: "Packing or on the way", icon: "progress" },
    { tab: "completed", value: byStatus.delivered, label: "Delivered", icon: "done" },
  ];

  return (
    <>
      {!razorpay.live ? (
        <p role="status" className="mb-3 rounded-xl border border-yellow-200 bg-yellow-50 px-3.5 py-2 text-[13px] font-medium text-yellow-900">
          Test mode on. Orders in this mode are not real payments.
        </p>
      ) : null}

      <AdminHeader
        title="Orders"
        description="Track payment and fulfillment, ship parcels, and keep customers in the loop."
        action={
          <Link
            href={ordersHref({ tab: "needs" })}
            className="inline-flex items-center rounded-full bg-[linear-gradient(180deg,#e8d48a_0%,#c9a227_100%)] px-3.5 py-2 text-xs font-semibold text-[#1c1f26]"
          >
            Fulfill orders
          </Link>
        }
      />

      {unreadPaid > 0 && list.tab !== "needs" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-3">
          <p className="text-sm text-neutral-800">
            <span className="font-semibold text-neutral-950">{pluralize(unreadPaid, "new paid order")}.</span> Opening an order marks its
            alert read.
          </p>
          <Link
            href={ordersHref({ tab: "needs" })}
            className={cn("group inline-flex items-center gap-1.5 rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]", focusRing)}
          >
            Needs action
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <OrdersStatCards cards={cards} activeTab={list.tab} params={list} />

      <OrdersBulkBar toolbar={false} />

      <section
        id="orders-list"
        className="mb-16 scroll-mt-24 rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <nav
          role="tablist"
          aria-label="Order views"
          className="flex gap-1 overflow-x-auto border-b border-neutral-200 px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((tab) => {
            const active = list.tab === tab.id;
            const count = tabCounts[tab.id];
            const hot = tab.id === "needs" && count > 0;
            return (
              <Link
                key={tab.id}
                role="tab"
                aria-selected={active}
                href={ordersHref({ ...list, tab: tab.id })}
                scroll={false}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 rounded-t-md px-2.5 py-3 text-[13px] transition",
                  active ? "font-semibold text-neutral-950" : "font-medium text-neutral-500 hover:text-neutral-900",
                  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c9a227]",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "min-w-[1.4rem] rounded-full px-1.5 py-px text-center text-[11px] tabular-nums",
                    hot ? "bg-amber-100 font-bold text-amber-800" : "bg-neutral-100 font-medium text-neutral-500",
                  )}
                >
                  {count}
                </span>
                {active ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#c9a227]" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>

        <OrdersToolbar q={list.q} tab={list.tab} filters={{ status: list.status, payment: list.payment, from: list.from, to: list.to }} />

        <Suspense key={JSON.stringify({ ...list, page })} fallback={<OrdersSkeleton />}>
          <OrdersList list={list} page={page} now={now} anyOrders={tabCounts.all > 0} />
        </Suspense>
      </section>
    </>
  );
}

async function OrdersList({ list, page, now, anyOrders }: { list: ListParams; page: number; now: Date; anyOrders: boolean }) {
  const data = await getAdminOrders({ ...list, page });
  const filtered = Boolean(list.q || list.status || list.payment || list.from || list.to || list.tab !== "all");

  if (!data.orders.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
        <p className="text-sm text-neutral-500">
          {anyOrders || filtered ? "No orders match these filters." : "No orders yet. Paid checkouts will show up here for packing and tracking."}
        </p>
        {filtered ? (
          <Link
            href="/admin/orders"
            scroll={false}
            className={cn("rounded-lg border border-neutral-200 px-3.5 py-2 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50", focusRing)}
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-100 px-4 py-2 sm:hidden">
        <OrdersSelectAll />
        <span className="text-xs font-medium text-neutral-500">Select all on this page</span>
      </div>

      <div className="sm:overflow-x-auto">
        <div
          className={cn(rowGridClass, "hidden border-b border-neutral-100 bg-[#fafafa] px-4 py-2 text-xs font-medium text-neutral-500 sm:grid")}
        >
          <div className="[grid-area:sel]">
            <OrdersSelectAll />
          </div>
          <span className="[grid-area:ord]">Order</span>
          <span className="[grid-area:cus]">Customer</span>
          <span className="text-right [grid-area:tot]">Total</span>
          <span className="[grid-area:sta] sm:pl-3">Status</span>
          <span className="[grid-area:nxt]">Next step</span>
          <span className="sr-only [grid-area:more]">Actions</span>
        </div>

        <ul className="divide-y divide-neutral-100">
          {data.orders.map((order) => (
            <OrderRow key={order.id} order={order} now={now} />
          ))}
        </ul>
      </div>

      <div className="border-t border-neutral-100 px-4 py-3">
        {data.pageCount > 1 ? (
          <AdminPagination
            page={data.page}
            pages={data.pageCount}
            total={data.total}
            label="orders"
            hrefFor={(next) => ordersHref({ ...list, page: next })}
          />
        ) : (
          <p className="text-[13px] text-neutral-500">{pluralize(data.total, "order")}</p>
        )}
      </div>
    </>
  );
}

type ListOrder = Awaited<ReturnType<typeof getAdminOrders>>["orders"][number];

function paymentLine(order: ListOrder, status: string) {
  const method = order.paymentMethod ? paymentMethodName(order.paymentMethod) : "";
  const withMethod = (label: string) => (method ? `${label} · ${method}` : label);
  if (status === "pending") return "Not paid yet";
  if (!order.paidAt && status === "cancelled") return "Not paid";
  if (order.refundedCents > 0 && order.refundedCents >= order.totalCents) return withMethod("Refunded");
  if (order.refundedCents > 0) return withMethod("Partly refunded");
  return withMethod("Paid");
}

/** Payment only gets its own badge when something is wrong with it. */
function paymentProblem(order: ListOrder, status: string): { label: string; tone: BadgeTone } | null {
  if (status === "pending") return { label: "Unpaid", tone: "amber" };
  if (order.refundedCents > 0 && order.refundedCents >= order.totalCents) return { label: "Refunded", tone: "rose" };
  if (order.refundedCents > 0) return { label: "Partly refunded", tone: "amber" };
  // TODO(api): ShopOrder has no failed-payment state; show a "Failed" badge once the API exposes it.
  return null;
}

type BadgeTone = "amber" | "blue" | "green" | "rose" | "neutral";

function StatusBadge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "amber"
          ? "bg-amber-50 text-amber-800"
          : tone === "blue"
            ? "bg-sky-50 text-sky-800"
            : tone === "green"
              ? "bg-emerald-50 text-emerald-700"
              : tone === "rose"
                ? "bg-rose-50 text-rose-700"
                : "bg-neutral-100 text-neutral-600",
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const FULFILLMENT: Record<string, { label: string; tone: BadgeTone; percent?: number }> = {
  pending: { label: "Needs action", tone: "amber" },
  paid: { label: "Needs action", tone: "amber" },
  packing: { label: "Packing", tone: "blue", percent: 33 },
  shipped: { label: "Shipped", tone: "blue", percent: 66 },
  delivered: { label: "Delivered", tone: "green" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

const primaryLinkClass = cn(
  "relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1c1f26] px-3.5 py-2 text-[13px] font-semibold text-white shadow-[0_6px_14px_-8px_rgba(28,31,38,0.8)] transition hover:-translate-y-px hover:bg-black",
  focusRing,
);

function OrderRow({ order, now }: { order: ListOrder; now: Date }) {
  const status = normalizeStatus(order.status);
  const code = orderCode(order.id);
  const detail = `/admin/orders/${order.id}`;
  const fulfillment = FULFILLMENT[status];
  const needsAction = status === "pending" || status === "paid" || status === "packing";
  const problem = paymentProblem(order, status);
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const place = titleCase([order.city, order.region].filter(Boolean).join(", "));
  const whatsapp = whatsappLink(order.phone, customerWhatsappMessage(order)) || undefined;
  const phone = order.phone.replace(/[^\d+]/g, "");

  return (
    <li
      className={cn(
        rowGridClass,
        "group relative px-4 py-3.5 transition-colors focus-within:bg-neutral-50 hover:bg-neutral-50",
        needsAction && "shadow-[inset_3px_0_0_#d97706]",
      )}
    >
      <div className="relative z-10 self-start [grid-area:sel] sm:self-center">
        <OrderSelectBox id={order.id} label={code} />
      </div>

      <div className="min-w-0 [grid-area:ord]">
        <Link
          href={detail}
          className="text-[15px] font-bold text-neutral-950 outline-none after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[#c9a227]"
        >
          #{code}
        </Link>
        <p className="text-xs text-neutral-500">{formatRelativeDateTime(order.createdAt, now)}</p>
      </div>

      <div className="min-w-0 [grid-area:cus]">
        <p className="truncate text-sm font-medium text-neutral-900">{order.shippingName || order.email}</p>
        <p className="truncate text-xs text-neutral-500">
          {pluralize(itemCount, "item")}
          {place ? ` · ${place}` : ""}
        </p>
      </div>

      <div className="self-start text-right [grid-area:tot] sm:self-center">
        <p className="text-sm font-bold tabular-nums text-neutral-950">{formatMoney(order.totalCents)}</p>
        <p className="whitespace-nowrap text-xs text-neutral-500">{paymentLine(order, status)}</p>
      </div>

      <div className="min-w-0 [grid-area:sta] sm:pl-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={fulfillment.tone}>{fulfillment.label}</StatusBadge>
          {problem ? <StatusBadge tone={problem.tone}>{problem.label}</StatusBadge> : null}
        </div>
        {fulfillment.percent ? (
          <div
            role="progressbar"
            aria-label={`${fulfillment.label}, ${fulfillment.percent}% complete`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fulfillment.percent}
            className="mt-2 h-1 max-w-[9rem] overflow-hidden rounded-full bg-neutral-200"
          >
            <div className="h-full rounded-full bg-sky-600" style={{ width: `${fulfillment.percent}%` }} />
          </div>
        ) : null}
      </div>

      <div className="min-w-0 [grid-area:nxt]">
        {status === "pending" ? (
          <a
            href={whatsapp ?? `mailto:${order.email}`}
            {...(whatsapp ? { target: "_blank", rel: "noreferrer" } : {})}
            className={primaryLinkClass}
          >
            <MessageCircle className="h-4 w-4 text-[#e4c65a]" aria-hidden="true" />
            Follow up payment
          </a>
        ) : status === "paid" ? (
          <OrderNextStepButton orderId={order.id} status="packing" label="Pack" />
        ) : status === "packing" ? (
          <OrderNextStepButton orderId={order.id} status="shipped" label="Ship" />
        ) : status === "shipped" || status === "delivered" ? (
          <div className="text-xs leading-5 text-neutral-500">
            {/* TODO(api): no estimated-delivery field on ShopOrder; show "Arrives {date}" for shipped orders once it exists. */}
            {status === "delivered" && order.deliveredAt ? (
              <p className="flex items-center gap-1 font-medium text-emerald-700">
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Delivered {formatShortDate(order.deliveredAt, now)}
              </p>
            ) : null}
            {order.trackingCode ? (
              <p className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-neutral-400">Tracking</span>
                <span className="font-mono text-[11px] font-medium tracking-tight text-neutral-700">{order.trackingCode}</span>
                <CopyButton value={order.trackingCode} label={`Copy tracking number ${order.trackingCode}`} />
              </p>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-neutral-400">Nothing to do</span>
        )}
      </div>

      <div className="[grid-area:more]">
        <OrderRowMenu
          orderId={order.id}
          status={order.status}
          links={{ whatsapp, phone: phone || undefined, email: order.email, slip: `${detail}/slip` }}
        />
      </div>
    </li>
  );
}