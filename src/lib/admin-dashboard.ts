import { getFulfillmentSnapshot } from "@/lib/admin-orders";
import { isLowStock } from "@/lib/inventory";
import { prisma } from "@/lib/db";

export type DashboardRange = "7d" | "30d" | "90d" | "all";

export function parseDashboardRange(value: string | undefined): DashboardRange {
  if (value === "7d" || value === "90d" || value === "all") return value;
  return "30d";
}

export function rangeStart(range: DashboardRange) {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start;
}

const paidStatuses = ["paid", "packing", "shipped", "delivered"] as const;

export async function getAdminDashboard(range: DashboardRange) {
  const start = rangeStart(range);
  const createdAt = start ? { gte: start } : undefined;
  const orderWhere = createdAt ? { createdAt } : {};
  const paidWhere = {
    ...(createdAt ? { createdAt } : {}),
    status: { in: [...paidStatuses] },
  };

  const [
    revenueAgg,
    orderCount,
    paidOrderCount,
    productCount,
    customerCount,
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
  ] = await Promise.all([
    prisma.shopOrder.aggregate({
      where: paidWhere,
      _sum: { totalCents: true },
    }),
    prisma.shopOrder.count({ where: orderWhere }),
    prisma.shopOrder.count({ where: paidWhere }),
    prisma.puzzle.count(),
    prisma.user.count(),
    prisma.puzzle.count({ where: { published: true } }),
    prisma.enquiry.count({ where: { read: false } }),
    prisma.shopOrder.findMany({
      where: orderWhere,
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
      select: { createdAt: true, totalCents: true },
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
  ]);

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
    const key = order.createdAt.toISOString().slice(0, 10);
    salesByDay.set(key, (salesByDay.get(key) || 0) + order.totalCents);
  }

  const chartDays = start
    ? Array.from({ length: range === "7d" ? 7 : range === "90d" ? 90 : 30 }, (_, index) => {
        const day = new Date(start);
        day.setDate(start.getDate() + index);
        return day.toISOString().slice(0, 10);
      })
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
      revenueCents: revenueAgg._sum.totalCents || 0,
      orders: orderCount,
      paidOrders: paidOrderCount,
      aovCents: paidOrderCount ? Math.round((revenueAgg._sum.totalCents || 0) / paidOrderCount) : 0,
      products: productCount,
      publishedProducts: publishedCount,
      customers: customerCount,
      unreadEnquiries,
    },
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
