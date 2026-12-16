import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

const PAGE_SIZE = 25;
const paidStatuses = ["paid", "packing", "shipped", "delivered"] as const;

export type CustomerFilter = {
  q?: string;
  segment?: string;
  page?: number;
};

export function parseCustomerSegment(value: string | undefined) {
  if (value === "buyers" || value === "accounts" || value === "disabled") return value;
  return "all";
}

export async function getAdminCustomers(filter: CustomerFilter) {
  const q = (filter.q ?? "").trim();
  const segment = parseCustomerSegment(filter.segment);
  const page = Math.max(1, filter.page ?? 1);

  const where: Prisma.UserWhereInput = {};
  if (segment === "disabled") where.disabled = true;
  if (segment === "accounts") where.passwordHash = { not: "" };
  if (segment === "buyers") where.orders = { some: { status: { in: [...paidStatuses] } } };

  if (q) {
    where.OR = [
      { email: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      { tags: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        tags: true,
        disabled: true,
        passwordHash: true,
        createdAt: true,
        _count: { select: { orders: true, reviews: true, downloads: true } },
        orders: {
          where: { status: { in: [...paidStatuses] } },
          select: { totalCents: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const [allCount, accountCount, buyerCount, disabledCount] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { passwordHash: { not: "" } } }),
    prisma.user.count({ where: { orders: { some: { status: { in: [...paidStatuses] } } } } }),
    prisma.user.count({ where: { disabled: true } }),
  ]);

  return {
    customers: users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      tags: user.tags,
      disabled: user.disabled,
      hasAccount: Boolean(user.passwordHash),
      createdAt: user.createdAt,
      orderCount: user._count.orders,
      reviewCount: user._count.reviews,
      downloadCount: user._count.downloads,
      lifetimeCents: user.orders.reduce((sum, order) => sum + order.totalCents, 0),
    })),
    total,
    page,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    counts: {
      all: allCount,
      accounts: accountCount,
      buyers: buyerCount,
      disabled: disabledCount,
    },
  };
}

export async function getAdminCustomer(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      orders: { include: { items: true }, orderBy: { createdAt: "desc" }, take: 40 },
      reviews: {
        include: { puzzle: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      downloads: {
        include: { puzzle: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!user) return null;

  const email = user.email.toLowerCase();
  const [enquiries, guestOrders] = await Promise.all([
    prisma.enquiry.findMany({
      where: { email: { equals: email, mode: "insensitive" } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.shopOrder.findMany({
      where: {
        userId: null,
        email: { equals: email, mode: "insensitive" },
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const paidOrders = user.orders.filter((order) => paidStatuses.includes(order.status as (typeof paidStatuses)[number]));
  const lifetimeCents = paidOrders.reduce((sum, order) => sum + order.totalCents, 0);

  return {
    user,
    enquiries,
    guestOrders,
    lifetimeCents,
    paidOrderCount: paidOrders.length,
  };
}

export function parseTags(raw: string) {
  return [...new Set(raw.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
}

export function formatTags(raw: string) {
  return parseTags(raw).join(", ");
}
