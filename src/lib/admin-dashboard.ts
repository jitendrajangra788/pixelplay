import { getFulfillmentSnapshot } from "@/lib/admin-orders";
import { isLowStock } from "@/lib/inventory";
import { prisma } from "@/lib/db";

export type DashboardRange = "7d" | "30d" | "90d" | "all";

export function parseDashboardRange(value: string | undefined): DashboardRange {
  if (value === "7d" || value === "90d" || value === "all") return value;
  return "30d";
}

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function rangeDays(range: DashboardRange) {
  return range === "7d" ? 7 : range === "90d" ? 90 : 30;
}

/** Midnight in India (IST) `daysAgo` days back, as a UTC instant. */
export function istDayStart(daysAgo = 0) {
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS - daysAgo * DAY_MS);
}

/** Calendar day (YYYY-MM-DD) in India for a UTC instant. */
export function istDayKey(date: Date) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function rangeStart(range: DashboardRange) {
  if (range === "all") return null;
  return istDayStart(rangeDays(range) - 1);
}

export const paidStatuses = ["paid", "packing", "shipped", "delivered"] as const;

/**
 * Orders paid through the demo gateway (no Razorpay payment id) are test checkouts.
 * Real revenue only counts payments Razorpay actually captured.
 */
export function realOrderWhere(includeTest: boolean) {
  return includeTest ? {} : { razorpayPaymentId: { not: "" } };
}

export async function getAdminDashboard(range: DashboardRange, includeTest = false) {
  const start = rangeStart(range);
  const createdAt = start ? { gte: start } : undefined;
  const real = realOrderWhere(includeTest);
  const orderWhere = { ...(createdAt ? { createdAt } : {}), ...real };
  const paidWhere = { ...orderWhere, status: { in: [...paidStatuses] } };
  const previousWhere = start
    ? { ...real, status: { in: [...paidStatuses] }, createdAt: { gte: new Date(start.getTime() - rangeDays(range) * DAY_MS), lt: start } }
    : null;
  const testPaidWhere = {
    ...(createdAt ? { createdAt } : {}),
    razorpayPaymentId: "",
    status: { in: [...paidStatuses] },
  };

  const [
    revenueAgg,
    orderCount,
    paidOrderCount,
    productCount,
    buyerGroups,
    accountCount,
    newAccounts,
    publishedCount,
    unreadEnquiries,
    recentOrders,
    paidLineItems,
    salesOrders,
    categories,
    seoSetting,
    puzzlesSeo,
    blogsSeo,
    lowStockProducts,
    previousAgg,
    testAgg,
  ] = await Promise.all([
    prisma.shopOrder.aggregate({
      where: paidWhere,
      _sum: { totalCents: true, refundedCents: true },
    }),
    prisma.shopOrder.count({ where: orderWhere }),
    prisma.shopOrder.count({ where: paidWhere }),
    prisma.puzzle.count(),
    prisma.shopOrder.groupBy({ by: ["email"], where: paidWhere }),
    prisma.user.count(),
    prisma.user.count({ where: createdAt ? { createdAt } : {} }),
    prisma.puzzle.count({ where: { published: true } }),
    prisma.enquiry.count({ where: { read: false } }),
    prisma.shopOrder.findMany({
      where: createdAt ? { createdAt } : {},
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.shopOrderItem.findMany({
      where: { order: paidWhere },
      select: { title: true, quantity: true, priceCents: true },
    }),
    prisma.shopOrder.findMany({
      where: paidWhere,
      select: { createdAt: true, totalCents: true, refundedCents: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.category.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { puzzles: true } },
      },
      orderBy: { name: "asc" },
      take: 8,
    }),
    prisma.setting.findUnique({
      where: { id: "site" },
      select: { seoTitle: true, seoDescription: true, siteName: true },
    }),
    prisma.puzzle.findMany({
      select: { seoTitle: true, seoDescription: true },
    }),
    prisma.blog.findMany({
      select: { seoTitle: true, seoDescription: true },
    }),
    prisma.puzzle.findMany({
      where: { trackInventory: true },
      select: { id: true, name: true, sku: true, stockQty: true, lowStockAt: true, allowBackorder: true, trackInventory: true },
      orderBy: { stockQty: "asc" },
      take: 40,
    }),
    previousWhere ? prisma.shopOrder.aggregate({ where: previousWhere, _sum: { totalCents: true, refundedCents: true } }) : null,
    includeTest ? null : prisma.shopOrder.aggregate({ where: testPaidWhere, _sum: { totalCents: true }, _count: true }),
  ]);

  const revenueCents = (revenueAgg._sum.totalCents || 0) - (revenueAgg._sum.refundedCents || 0);
  const previousRevenueCents = previousAgg ? (previousAgg._sum.totalCents || 0) - (previousAgg._sum.refundedCents || 0) : null;
  const revenueChange =
    previousRevenueCents === null ? null : previousRevenueCents > 0 ? Math.round(((revenueCents - previousRevenueCents) / previousRevenueCents) * 100) : null;

  const topMap = new Map<string, { quantity: number; revenueCents: number }>();
  for (const item of paidLineItems) {
    const current = topMap.get(item.title) || { quantity: 0, revenueCents: 0 };
    current.quantity += item.quantity;
    current.revenueCents += item.priceCents * item.quantity;
    topMap.set(item.title, current);
  }
  const topSelling = [...topMap.entries()]
    .map(([title, stats]) => ({ title, ...stats }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6);

  const salesByDay = new Map<string, number>();
  for (const order of salesOrders) {
    const key = istDayKey(order.createdAt);
    salesByDay.set(key, (salesByDay.get(key) || 0) + order.totalCents - order.refundedCents);
  }

  const chartDays = start
    ? Array.from({ length: rangeDays(range) }, (_, index) => istDayKey(new Date(start.getTime() + index * DAY_MS)))
    : [...salesByDay.keys()].sort();

  const salesChart = chartDays.map((day) => ({
    day,
    totalCents: salesByDay.get(day) || 0,
  }));

  const puzzlesMissingSeo = puzzlesSeo.filter((row) => !row.seoTitle?.trim() || !row.seoDescription?.trim()).length;
  const blogsMissingSeo = blogsSeo.filter((row) => !row.seoTitle?.trim() || !row.seoDescription?.trim()).length;
  const globalSeoReady = Boolean(seoSetting?.seoTitle?.trim() && seoSetting?.seoDescription?.trim());
  const seoChecks = [
    { label: "Global SEO title", ok: Boolean(seoSetting?.seoTitle?.trim()) },
    { label: "Global meta description", ok: Boolean(seoSetting?.seoDescription?.trim()) },
    { label: "Site name set", ok: Boolean(seoSetting?.siteName?.trim()) },
    { label: "All puzzles have SEO", ok: puzzlesMissingSeo === 0 },
    { label: "All blogs have SEO", ok: blogsMissingSeo === 0 },
  ];
  const seoScore = Math.round((seoChecks.filter((item) => item.ok).length / seoChecks.length) * 100);

  const lowStock = lowStockProducts.filter((product) => isLowStock(product)).slice(0, 8);
  const fulfillment = await getFulfillmentSnapshot();
  const now = new Date();
  const [liveBlogs, scheduledBlogs, publishedPhotos, publishedVideos, activeFaqs] = await Promise.all([
    prisma.blog.count({
      where: { published: true, OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
    }),
    prisma.blog.count({ where: { published: true, publishAt: { gt: now } } }),
    prisma.photo.count({ where: { published: true } }),
    prisma.video.count({ where: { published: true } }),
    prisma.faq.count({ where: { active: true } }),
  ]);

  return {
    range,
    metrics: {
      revenueCents,
      revenueChange,
      refundedCents: revenueAgg._sum.refundedCents || 0,
      orders: orderCount,
      paidOrders: paidOrderCount,
      aovCents: paidOrderCount ? Math.round(revenueCents / paidOrderCount) : 0,
      products: productCount,
      publishedProducts: publishedCount,
      buyers: buyerGroups.length,
      accounts: accountCount,
      newAccounts,
      unreadEnquiries,
    },
    includeTest,
    testOrders: testAgg ? { count: testAgg._count, totalCents: testAgg._sum.totalCents || 0 } : null,
    salesChart,
    recentOrders,
    topSelling,
    categories,
    lowStock,
    fulfillment,
    content: {
      liveBlogs,
      scheduledBlogs,
      publishedPhotos,
      publishedVideos,
      activeFaqs,
    },
    seo: {
      score: seoScore,
      ready: globalSeoReady,
      checks: seoChecks,
      puzzlesMissingSeo,
      blogsMissingSeo,
    },
  };
}
