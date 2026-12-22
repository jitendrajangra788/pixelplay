import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

const PAGE_SIZE = 25;
const paidStatuses = ["paid", "packing", "shipped", "delivered"] as const;

export type CustomerFilter = {
  q?: string;
  segment?: string;
  page?: number;
};

export const VIP_SPEND_CENTS = 500000;
export const AT_RISK_DAYS = 60;

const SEGMENTS = ["buyers", "accounts", "disabled", "vip", "repeat", "at-risk", "no-order"] as const;
export type CustomerSegment = (typeof SEGMENTS)[number] | "all";

export function parseCustomerSegment(value: string | undefined): CustomerSegment {
  return (SEGMENTS as readonly string[]).includes(value ?? "") ? (value as CustomerSegment) : "all";
}

export type BuyerStats = { orders: number; spendCents: number; lastOrderAt: Date; firstOrderAt: Date };

/** Paid-order totals per registered customer, used for segments and LTV badges. */
export async function getBuyerStats() {
  const rows = await prisma.shopOrder.groupBy({
    by: ["userId"],
    where: { userId: { not: null }, status: { in: [...paidStatuses] } },
    _count: { _all: true },
    _sum: { totalCents: true },
    _max: { createdAt: true },
    _min: { createdAt: true },
  });
  const map = new Map<string, BuyerStats>();
  for (const row of rows) {
    if (!row.userId || !row._max.createdAt || !row._min.createdAt) continue;
    map.set(row.userId, {
      orders: row._count._all,
      spendCents: row._sum.totalCents ?? 0,
      lastOrderAt: row._max.createdAt,
      firstOrderAt: row._min.createdAt,
    });
  }
  return map;
}

export function customerSegmentOf(stats: BuyerStats | undefined): { id: string; label: string; tone: "accent" | "ok" | "warn" | "neutral" } {
  if (!stats) return { id: "no-order", label: "No orders", tone: "neutral" };
  if (stats.spendCents >= VIP_SPEND_CENTS) return { id: "vip", label: "VIP", tone: "accent" };
  const idleDays = (Date.now() - stats.lastOrderAt.getTime()) / 86_400_000;
  if (idleDays > AT_RISK_DAYS) return { id: "at-risk", label: "At risk", tone: "warn" };
  if (stats.orders > 1) return { id: "repeat", label: "Repeat", tone: "ok" };
  return { id: "new", label: "New buyer", tone: "neutral" };
}

function segmentIds(stats: Map<string, BuyerStats>, segment: CustomerSegment) {
  const ids: string[] = [];
  const cutoff = Date.now() - AT_RISK_DAYS * 86_400_000;
  for (const [id, row] of stats) {
    if (segment === "vip" && row.spendCents >= VIP_SPEND_CENTS) ids.push(id);
    if (segment === "repeat" && row.orders > 1) ids.push(id);
    if (segment === "at-risk" && row.lastOrderAt.getTime() < cutoff) ids.push(id);
  }
  return ids;
}

export function segmentWhere(stats: Map<string, BuyerStats>, segment: CustomerSegment): Prisma.UserWhereInput {
  if (segment === "disabled") return { disabled: true };
  if (segment === "accounts") return { passwordHash: { not: "" } };
  if (segment === "buyers") return { id: { in: [...stats.keys()] } };
  if (segment === "no-order") return { id: { notIn: [...stats.keys()] } };
  if (segment === "vip" || segment === "repeat" || segment === "at-risk") return { id: { in: segmentIds(stats, segment) } };
  return {};
}

export const SEGMENT_LABELS: Record<Exclude<CustomerSegment, "all">, string> = {
  buyers: "Buyers",
  accounts: "Registered",
  disabled: "Disabled",
  vip: "VIP",
  repeat: "Repeat",
  "at-risk": "At risk",
  "no-order": "No orders",
};

export async function getAdminCustomers(filter: CustomerFilter) {
  const q = (filter.q ?? "").trim();
  const segment = parseCustomerSegment(filter.segment);
  const page = Math.max(1, filter.page ?? 1);

  const stats = await getBuyerStats();
  const where: Prisma.UserWhereInput = segmentWhere(stats, segment);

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

  const [allCount, accountCount, disabledCount] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { passwordHash: { not: "" } } }),
    prisma.user.count({ where: { disabled: true } }),
  ]);

  return {
    customers: users.map((user) => ({
      segment: customerSegmentOf(stats.get(user.id)),
      lastOrderAt: stats.get(user.id)?.lastOrderAt ?? null,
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
      buyers: stats.size,
      disabled: disabledCount,
      vip: segmentIds(stats, "vip").length,
      repeat: segmentIds(stats, "repeat").length,
      "at-risk": segmentIds(stats, "at-risk").length,
      "no-order": Math.max(0, allCount - stats.size),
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
  const dates = paidOrders.map((order) => order.createdAt.getTime());
  const stats: BuyerStats | undefined = paidOrders.length
    ? {
        orders: paidOrders.length,
        spendCents: lifetimeCents,
        lastOrderAt: new Date(Math.max(...dates)),
        firstOrderAt: new Date(Math.min(...dates)),
      }
    : undefined;

  return {
    user,
    enquiries,
    guestOrders,
    lifetimeCents,
    paidOrderCount: paidOrders.length,
    aovCents: paidOrders.length ? Math.round(lifetimeCents / paidOrders.length) : 0,
    stats,
    segment: customerSegmentOf(stats),
  };
}

export const CAMPAIGN_AUDIENCES = ["buyers", "vip", "repeat", "at-risk", "no-order", "accounts", "newsletter"] as const;
export type CampaignAudience = (typeof CAMPAIGN_AUDIENCES)[number];

export function parseCampaignAudience(value: string | undefined | null): CampaignAudience {
  return (CAMPAIGN_AUDIENCES as readonly string[]).includes(value ?? "") ? (value as CampaignAudience) : "buyers";
}

export const AUDIENCE_LABELS: Record<CampaignAudience, string> = {
  buyers: "All buyers",
  vip: "VIP customers",
  repeat: "Repeat customers",
  "at-risk": "At-risk customers",
  "no-order": "Signed up, never ordered",
  accounts: "All registered accounts",
  newsletter: "Newsletter subscribers",
};

export async function getCampaignRecipients(audience: CampaignAudience, stats?: Map<string, BuyerStats>) {
  if (audience === "newsletter") {
    const rows = await prisma.newsletterSubscriber.findMany({ where: { active: true }, select: { email: true }, take: 2000 });
    return rows.map((row) => ({ email: row.email, name: "" }));
  }
  const buyerStats = stats ?? (await getBuyerStats());
  const users = await prisma.user.findMany({
    where: { AND: [segmentWhere(buyerStats, audience), { disabled: false }] },
    select: { email: true, name: true },
    take: 2000,
  });
  return users;
}

export async function getCampaignAudienceCounts() {
  const stats = await getBuyerStats();
  const entries = await Promise.all(
    CAMPAIGN_AUDIENCES.map(async (audience) => [audience, (await getCampaignRecipients(audience, stats)).length] as const),
  );
  return Object.fromEntries(entries) as Record<CampaignAudience, number>;
}

export function parseTags(raw: string) {
  return [...new Set(raw.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
}

export function formatTags(raw: string) {
  return parseTags(raw).join(", ");
}
