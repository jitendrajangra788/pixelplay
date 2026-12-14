import { prisma } from "@/lib/db";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-tracking";
import { Prisma } from "@prisma/client";

export type OrderListFilter = {
  status?: string;
  q?: string;
  page?: number;
};

const PAGE_SIZE = 25;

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

  const where: Prisma.ShopOrderWhereInput = {};
  if (status === "open") {
    where.status = { in: ["pending", "paid", "packing", "shipped"] };
  } else if (status === "fulfill") {
    where.status = { in: ["paid", "packing"] };
  } else if (status !== "all") {
    where.status = status;
  }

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
    prisma.shopOrder.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((key) => [key, 0])) as Record<OrderStatus, number>;
  for (const row of counts) {
    if ((ORDER_STATUSES as readonly string[]).includes(row.status)) {
      byStatus[row.status as OrderStatus] = row._count._all;
    }
  }

  return {
    orders,
    total,
    page,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    byStatus,
    openCount: byStatus.pending + byStatus.paid + byStatus.packing + byStatus.shipped,
    fulfillCount: byStatus.paid + byStatus.packing,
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
