import { prisma } from "@/lib/db";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-tracking";
import { Prisma } from "@prisma/client";

export type OrderListFilter = {
  status?: string;
  q?: string;
  page?: number;
  tab?: string;
  /** Inclusive IST calendar days, YYYY-MM-DD. */
  from?: string;
  to?: string;
  payment?: string;
};

const PAGE_SIZE = 25;

export const ORDER_TABS = ["all", "needs", "progress", "completed", "cancelled"] as const;
export type OrderTab = (typeof ORDER_TABS)[number];

/** Statuses behind each list tab. Packing is in both: it is under way, and still needs "Ship". */
export const ORDER_TAB_STATUSES: Record<Exclude<OrderTab, "all">, OrderStatus[]> = {
  needs: ["pending", "paid", "packing"],
  progress: ["packing", "shipped"],
  completed: ["delivered"],
  cancelled: ["cancelled"],
};

export function parseOrderTab(value: string | undefined): OrderTab {
  return (ORDER_TABS as readonly string[]).includes(value ?? "") ? (value as OrderTab) : "all";
}

export const ORDER_PAYMENT_FILTERS = ["paid", "unpaid", "refunded"] as const;
export type OrderPaymentFilter = (typeof ORDER_PAYMENT_FILTERS)[number];

export function parseOrderPaymentFilter(value: string | undefined): OrderPaymentFilter | "" {
  return (ORDER_PAYMENT_FILTERS as readonly string[]).includes(value ?? "") ? (value as OrderPaymentFilter) : "";
}

export function parseIsoDay(value: string | undefined) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00+05:30`)) ? value : "";
}

function istDayStart(day: string) {
  return new Date(`${day}T00:00:00+05:30`);
}

export function parseOrderStatusFilter(value: string | undefined): OrderStatus | "all" | "open" | "fulfill" {
  if (!value || value === "all") return "all";
  if (value === "open") return "open";
  if (value === "fulfill" || value === "to-fulfill") return "fulfill";
  if ((ORDER_STATUSES as readonly string[]).includes(value)) return value as OrderStatus;
  return "all";
}

export async function getAdminOrders(filter: OrderListFilter) {
  const status = parseOrderStatusFilter(filter.status);
  const q = (filter.q ?? "").trim();
  const page = Math.max(1, filter.page ?? 1);
  const tab = parseOrderTab(filter.tab);
  const payment = parseOrderPaymentFilter(filter.payment);
  const from = parseIsoDay(filter.from);
  const to = parseIsoDay(filter.to);

  const where: Prisma.ShopOrderWhereInput = {};
  const and: Prisma.ShopOrderWhereInput[] = [];
  if (status === "open") {
    where.status = { in: ["pending", "paid", "packing", "shipped"] };
  } else if (status === "fulfill") {
    where.status = { in: ["paid", "packing"] };
  } else if (status !== "all") {
    where.status = status;
  }
  if (tab !== "all") and.push({ status: { in: ORDER_TAB_STATUSES[tab] } });
  if (payment === "paid") and.push({ paidAt: { not: null } });
  else if (payment === "unpaid") and.push({ paidAt: null });
  else if (payment === "refunded") and.push({ refundedCents: { gt: 0 } });
  if (from) and.push({ createdAt: { gte: istDayStart(from) } });
  if (to) and.push({ createdAt: { lt: new Date(istDayStart(to).getTime() + 24 * 60 * 60 * 1000) } });
  if (and.length) where.AND = and;

  if (q) {
    const codeHint = q.replace(/[^a-zA-Z0-9]/g, "");
    where.OR = [
      { email: { contains: q, mode: "insensitive" } },
      { shippingName: { contains: q, mode: "insensitive" } },
      { trackingCode: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      ...(codeHint.length >= 4 ? [{ id: { endsWith: codeHint.toLowerCase() } }, { id: { contains: codeHint.toLowerCase() } }] : []),
    ];
  }

  const [total, orders, counts] = await Promise.all([
    prisma.shopOrder.count({ where }),
    prisma.shopOrder.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getAdminOrderCounts(),
  ]);

  return {
    orders,
    total,
    page,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    ...counts,
  };
}

/** Order counts per status and per list tab, ignoring list filters. */
export async function getAdminOrderCounts() {
  const counts = await prisma.shopOrder.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((key) => [key, 0])) as Record<OrderStatus, number>;
  for (const row of counts) {
    if ((ORDER_STATUSES as readonly string[]).includes(row.status)) {
      byStatus[row.status as OrderStatus] = row._count._all;
    }
  }

  const sum = (statuses: OrderStatus[]) => statuses.reduce((total, status) => total + byStatus[status], 0);
  const tabCounts: Record<OrderTab, number> = {
    all: sum([...ORDER_STATUSES]),
    needs: sum(ORDER_TAB_STATUSES.needs),
    progress: sum(ORDER_TAB_STATUSES.progress),
    completed: sum(ORDER_TAB_STATUSES.completed),
    cancelled: sum(ORDER_TAB_STATUSES.cancelled),
  };

  return {
    byStatus,
    openCount: byStatus.pending + byStatus.paid + byStatus.packing + byStatus.shipped,
    fulfillCount: byStatus.paid + byStatus.packing,
    tabCounts,
  };
}

export async function getFulfillmentSnapshot() {
  const [open, packing, shipped, deliveredToday] = await Promise.all([
    prisma.shopOrder.count({ where: { status: { in: ["paid", "packing"] } } }),
    prisma.shopOrder.count({ where: { status: "packing" } }),
    prisma.shopOrder.count({ where: { status: "shipped" } }),
    prisma.shopOrder.count({
      where: {
        status: "delivered",
        deliveredAt: { gte: startOfToday() },
      },
    }),
  ]);
  return { open, packing, shipped, deliveredToday };
}

function startOfToday() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day;
}
