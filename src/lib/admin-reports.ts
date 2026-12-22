import "server-only";

import { prisma } from "@/lib/db";

export const PAID_STATUSES = ["paid", "packing", "shipped", "delivered"] as const;

export type ReportRange = "today" | "7d" | "30d" | "90d" | "year" | "all" | "custom";

export type ReportFilter = {
  range: ReportRange;
  from?: string;
  to?: string;
  start: Date | null;
  end: Date | null;
};

/** @deprecated Prefer ReportRange — kept for older links */
export type DashboardRange = "7d" | "30d" | "90d" | "all";

export function parseReportRange(value: string | undefined | null): ReportRange {
  if (value === "today" || value === "7d" || value === "30d" || value === "90d" || value === "year" || value === "all" || value === "custom") {
    return value;
  }
  return "30d";
}

/** Back-compat for dashboard-style query params */
export function parseDashboardRange(value: string | undefined): DashboardRange {
  const range = parseReportRange(value);
  if (range === "7d" || range === "90d" || range === "all") return range;
  return "30d";
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function parseDateInput(value: string | undefined) {
  if (!value?.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildReportFilter(input: {
  range?: string | null;
  from?: string | null;
  to?: string | null;
}): ReportFilter {
  const range = parseReportRange(input.range);
  const now = new Date();
  const today = startOfDay(now);

  if (range === "all") return { range, start: null, end: null, from: undefined, to: undefined };

  if (range === "custom") {
    const fromDate = parseDateInput(input.from ?? undefined);
    const toDate = parseDateInput(input.to ?? undefined);
    let start = fromDate ? startOfDay(fromDate) : today;
    let end = toDate ? endOfDay(toDate) : endOfDay(now);
    if (start > end) {
      const swapStart = startOfDay(end);
      const swapEnd = endOfDay(start);
      start = swapStart;
      end = swapEnd;
    }
    return {
      range,
      start,
      end,
      from: (input.from ?? undefined) || undefined,
      to: (input.to ?? undefined) || undefined,
    };
  }

  if (range === "today") return { range, start: today, end: endOfDay(now) };
  if (range === "year") return { range, start: new Date(today.getFullYear(), 0, 1), end: endOfDay(now) };

  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));
  return { range, start, end: endOfDay(now) };
}

function dateWhere(filter: ReportFilter, field: "createdAt" | "paidAt" = "createdAt") {
  if (!filter.start && !filter.end) return {};
  return {
    [field]: {
      ...(filter.start ? { gte: filter.start } : {}),
      ...(filter.end ? { lte: filter.end } : {}),
    },
  };
}

function paidWhere(filter: ReportFilter) {
  return {
    status: { in: [...PAID_STATUSES] },
    ...dateWhere(filter, "createdAt"),
  };
}

function previousFilter(filter: ReportFilter): ReportFilter {
  if (!filter.start || !filter.end) return { range: "custom", start: null, end: null };
  const span = filter.end.getTime() - filter.start.getTime();
  const end = new Date(filter.start.getTime() - 1);
  const start = new Date(end.getTime() - span);
  return { range: "custom", start, end };
}

function dayKeys(filter: ReportFilter, byDay: Map<string, unknown>) {
  if (filter.start && filter.end) {
    const keys: string[] = [];
    const cursor = startOfDay(filter.start);
    const last = startOfDay(filter.end);
    const maxDays = 366;
    while (cursor <= last && keys.length < maxDays) {
      keys.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }
    return keys;
  }
  return [...byDay.keys()].sort();
}

function paginate<T>(rows: T[], page: number, pageSize: number) {
  const safePage = Math.max(1, page);
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = (safePage - 1) * pageSize;
  return {
    rows: rows.slice(start, start + pageSize),
    page: safePage,
    pages,
    total,
    pageSize,
  };
}

export async function getSalesReport(filter: ReportFilter, page = 1, pageSize = 20) {
  const prev = previousFilter(filter);
  const [orders, prevOrders, pendingCount, cancelledCount, refundOrders] = await Promise.all([
    prisma.shopOrder.findMany({
      where: paidWhere(filter),
      select: {
        id: true,
        email: true,
        shippingName: true,
        totalCents: true,
        shippingCents: true,
        discountCents: true,
        promoCode: true,
        status: true,
        createdAt: true,
        paidAt: true,
        paymentMethod: true,
        items: { select: { title: true, quantity: true, priceCents: true, puzzleId: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    prev.start
      ? prisma.shopOrder.findMany({
          where: paidWhere(prev),
          select: { totalCents: true, createdAt: true },
          take: 5000,
        })
      : Promise.resolve([] as Array<{ totalCents: number; createdAt: Date }>),
    prisma.shopOrder.count({
      where: { status: "pending", ...dateWhere(filter) },
    }),
    prisma.shopOrder.count({
      where: { status: "cancelled", ...dateWhere(filter) },
    }),
    prisma.shopOrder.findMany({
      where: {
        status: "cancelled",
        paidAt: { not: null },
        ...(filter.start || filter.end
          ? {
              OR: [
                {
                  cancelledAt: {
                    ...(filter.start ? { gte: filter.start } : {}),
                    ...(filter.end ? { lte: filter.end } : {}),
                  },
                },
                {
                  cancelledAt: null,
                  ...dateWhere(filter),
                },
              ],
            }
          : {}),
      },
      select: { totalCents: true },
      take: 5000,
    }),
  ]);

  const revenueCents = orders.reduce((sum, order) => sum + order.totalCents, 0);
  const discountCents = orders.reduce((sum, order) => sum + order.discountCents, 0);
  const shippingCents = orders.reduce((sum, order) => sum + order.shippingCents, 0);
  const aovCents = orders.length ? Math.round(revenueCents / orders.length) : 0;
  const refundCents = refundOrders.reduce((sum, order) => sum + order.totalCents, 0);
  const prevRevenue = prevOrders.reduce((sum, order) => sum + order.totalCents, 0);
  const revenueChangePct = prevRevenue > 0 ? Math.round(((revenueCents - prevRevenue) / prevRevenue) * 1000) / 10 : null;

  const byDay = new Map<string, { orders: number; revenueCents: number }>();
  for (const order of orders) {
    const day = order.createdAt.toISOString().slice(0, 10);
    const current = byDay.get(day) || { orders: 0, revenueCents: 0 };
    current.orders += 1;
    current.revenueCents += order.totalCents;
    byDay.set(day, current);
  }

  const prevByDay = new Map<string, number>();
  for (const order of prevOrders) {
    const day = order.createdAt.toISOString().slice(0, 10);
    prevByDay.set(day, (prevByDay.get(day) || 0) + order.totalCents);
  }

  const chartDays = dayKeys(filter, byDay);
  const salesChart = chartDays.map((day, index) => {
    const prevKeys = [...prevByDay.keys()].sort();
    const compareCents = prevKeys[index] != null ? prevByDay.get(prevKeys[index]) || 0 : 0;
    return {
      day,
      totalCents: byDay.get(day)?.revenueCents || 0,
      orders: byDay.get(day)?.orders || 0,
      compareCents,
    };
  });

  const paymentMap = new Map<string, { count: number; revenueCents: number }>();
  for (const order of orders) {
    const key = order.paymentMethod || "unknown";
    const current = paymentMap.get(key) || { count: 0, revenueCents: 0 };
    current.count += 1;
    current.revenueCents += order.totalCents;
    paymentMap.set(key, current);
  }

  const recent = paginate(orders, page, pageSize);

  return {
    filter,
    summary: {
      revenueCents,
      paidOrders: orders.length,
      aovCents,
      discountCents,
      shippingCents,
      pendingCount,
      cancelledCount,
      refundCents,
      prevRevenueCents: prevRevenue,
      revenueChangePct,
    },
    salesChart,
    payments: [...paymentMap.entries()]
      .map(([method, stats]) => ({ method, ...stats }))
      .sort((a, b) => b.revenueCents - a.revenueCents),
    recentOrders: recent.rows,
    recentPagination: recent,
  };
}

export async function getProductReport(filter: ReportFilter, page = 1, pageSize = 20) {
  const [items, stockRows] = await Promise.all([
    prisma.shopOrderItem.findMany({
      where: { order: paidWhere(filter) },
      select: { title: true, quantity: true, priceCents: true, puzzleId: true },
    }),
    prisma.puzzle.findMany({
      where: { trackInventory: true },
      select: {
        id: true,
        name: true,
        sku: true,
        stockQty: true,
        lowStockAt: true,
        published: true,
        category: { select: { name: true } },
      },
      orderBy: { stockQty: "asc" },
      take: 200,
    }),
  ]);

  const map = new Map<string, { title: string; puzzleId: string | null; quantity: number; revenueCents: number }>();
  for (const item of items) {
    const key = item.puzzleId || item.title;
    const current = map.get(key) || { title: item.title, puzzleId: item.puzzleId, quantity: 0, revenueCents: 0 };
    current.quantity += item.quantity;
    current.revenueCents += item.priceCents * item.quantity;
    map.set(key, current);
  }

  const ranked = [...map.values()].sort((a, b) => b.revenueCents - a.revenueCents);
  const bestSelling = [...map.values()].sort((a, b) => b.quantity - a.quantity);

  const puzzleIds = ranked.map((row) => row.puzzleId).filter(Boolean) as string[];
  const puzzles = puzzleIds.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: puzzleIds } },
        select: { id: true, sku: true, costCents: true, category: { select: { name: true } } },
      })
    : [];
  const puzzleMap = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));

  const products = ranked.map((row) => {
    const puzzle = row.puzzleId ? puzzleMap.get(row.puzzleId) : null;
    const costCents = puzzle ? puzzle.costCents * row.quantity : 0;
    return {
      ...row,
      sku: puzzle?.sku || "",
      category: puzzle?.category.name || "—",
      costCents,
      marginCents: row.revenueCents - costCents,
    };
  });

  const lowStock = stockRows.filter((row) => row.stockQty > 0 && row.stockQty <= row.lowStockAt);
  const outOfStock = stockRows.filter((row) => row.stockQty <= 0);

  const profit = products.reduce(
    (sum, row) => {
      const hasCost = row.puzzleId ? (puzzleMap.get(row.puzzleId)?.costCents ?? 0) > 0 : false;
      sum.revenueCents += row.revenueCents;
      if (hasCost) {
        sum.costedRevenueCents += row.revenueCents;
        sum.costCents += row.costCents;
      } else {
        sum.missingCost += 1;
      }
      return sum;
    },
    { revenueCents: 0, costedRevenueCents: 0, costCents: 0, missingCost: 0 },
  );

  return {
    profit: {
      ...profit,
      marginCents: profit.costedRevenueCents - profit.costCents,
      marginPct: profit.costedRevenueCents
        ? Math.round(((profit.costedRevenueCents - profit.costCents) / profit.costedRevenueCents) * 1000) / 10
        : null,
    },
    products: paginate(products, page, pageSize),
    bestSelling: bestSelling.slice(0, 10),
    topRevenue: products.slice(0, 10),
    lowStock: lowStock.slice(0, 20),
    outOfStock: outOfStock.slice(0, 20),
    allProducts: products,
  };
}

export async function getCategoryReport(filter: ReportFilter, page = 1, pageSize = 20) {
  const items = await prisma.shopOrderItem.findMany({
    where: { order: paidWhere(filter), puzzleId: { not: null } },
    select: { quantity: true, priceCents: true, puzzleId: true },
  });

  const puzzleIds = [...new Set(items.map((item) => item.puzzleId).filter(Boolean))] as string[];
  const puzzles = puzzleIds.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: puzzleIds } },
        select: { id: true, category: { select: { id: true, name: true } } },
      })
    : [];
  const puzzleMap = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));

  const map = new Map<string, { name: string; quantity: number; orders: number; revenueCents: number; orderKeys: Set<string> }>();
  for (const item of items) {
    if (!item.puzzleId) continue;
    const category = puzzleMap.get(item.puzzleId)?.category;
    if (!category) continue;
    const current = map.get(category.id) || {
      name: category.name,
      quantity: 0,
      orders: 0,
      revenueCents: 0,
      orderKeys: new Set<string>(),
    };
    current.quantity += item.quantity;
    current.revenueCents += item.priceCents * item.quantity;
    map.set(category.id, current);
  }

  const categories = [...map.values()]
    .map(({ orderKeys, ...row }) => {
      void orderKeys;
      return row;
    })
    .sort((a, b) => b.revenueCents - a.revenueCents);

  return {
    categories: paginate(categories, page, pageSize),
    top: categories.slice(0, 8),
    all: categories,
  };
}

export async function getPromoReport(filter: ReportFilter, page = 1, pageSize = 20) {
  const [orders, promos] = await Promise.all([
    prisma.shopOrder.findMany({
      where: { ...paidWhere(filter), promoCode: { not: "" } },
      select: { promoCode: true, discountCents: true, totalCents: true },
    }),
    prisma.promoCode.findMany({
      orderBy: { usedCount: "desc" },
      select: {
        code: true,
        label: true,
        type: true,
        usedCount: true,
        active: true,
        usageLimit: true,
        percentOff: true,
        amountCents: true,
      },
    }),
  ]);

  const map = new Map<string, { code: string; orders: number; discountCents: number; revenueCents: number }>();
  for (const order of orders) {
    const code = order.promoCode;
    const current = map.get(code) || { code, orders: 0, discountCents: 0, revenueCents: 0 };
    current.orders += 1;
    current.discountCents += order.discountCents;
    current.revenueCents += order.totalCents;
    map.set(code, current);
  }

  const rangeOrders = [...map.values()].sort((a, b) => b.orders - a.orders);

  return {
    rangeOrders: paginate(rangeOrders, page, pageSize),
    allRangeOrders: rangeOrders,
    catalog: promos,
    rangeLabel: filter.start ? `since ${filter.start.toISOString().slice(0, 10)}` : "all time",
  };
}

export async function getCustomerReport(filter: ReportFilter, page = 1, pageSize = 20) {
  const orders = await prisma.shopOrder.findMany({
    where: paidWhere(filter),
    select: {
      id: true,
      email: true,
      totalCents: true,
      userId: true,
      shippingName: true,
      city: true,
      region: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  const cityMap = new Map<string, { city: string; region: string; orders: number; revenueCents: number }>();
  for (const order of orders) {
    const city = order.city.trim();
    if (!city) continue;
    const key = city.toLowerCase();
    const current = cityMap.get(key) || { city, region: order.region, orders: 0, revenueCents: 0 };
    current.orders += 1;
    current.revenueCents += order.totalCents;
    cityMap.set(key, current);
  }
  const cities = [...cityMap.values()].sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 12);

  const map = new Map<
    string,
    {
      email: string;
      name: string;
      userId: string | null;
      orders: number;
      spendCents: number;
      lastOrderAt: Date;
      history: Array<{ id: string; totalCents: number; createdAt: Date }>;
    }
  >();

  for (const order of orders) {
    const key = order.email.toLowerCase();
    const current = map.get(key) || {
      email: key,
      name: order.shippingName || key,
      userId: order.userId,
      orders: 0,
      spendCents: 0,
      lastOrderAt: order.createdAt,
      history: [],
    };
    current.orders += 1;
    current.spendCents += order.totalCents;
    if (order.userId) current.userId = order.userId;
    if (order.shippingName) current.name = order.shippingName;
    if (order.createdAt > current.lastOrderAt) current.lastOrderAt = order.createdAt;
    if (current.history.length < 5) {
      current.history.push({ id: order.id, totalCents: order.totalCents, createdAt: order.createdAt });
    }
    map.set(key, current);
  }

  const buyers = [...map.values()];
  const returning = buyers.filter((row) => row.orders > 1).length;
  const newCustomers = filter.start
    ? await prisma.user.count({ where: { createdAt: { gte: filter.start, ...(filter.end ? { lte: filter.end } : {}) } } })
    : await prisma.user.count();

  const topSpenders = buyers.sort((a, b) => b.spendCents - a.spendCents);

  return {
    topSpenders: paginate(topSpenders, page, pageSize),
    allTopSpenders: topSpenders,
    uniqueBuyers: map.size,
    newCustomers,
    returningCustomers: returning,
    repeatRatePct: map.size ? Math.round((returning / map.size) * 1000) / 10 : 0,
    avgLtvCents: map.size ? Math.round(orders.reduce((sum, order) => sum + order.totalCents, 0) / map.size) : 0,
    cities,
  };
}

export function toCsv(rows: Array<Record<string, string | number>>) {
  if (!rows.length) return "empty\n";
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number) => {
    const text = String(value);
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((key) => escape(row[key] ?? "")).join(","))].join("\n");
}

export function toExcelXml(rows: Array<Record<string, string | number>>, sheetName = "Report") {
  const headers = rows.length ? Object.keys(rows[0]) : ["empty"];
  const escape = (value: string | number) =>
    String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  const headerRow = `<Row>${headers.map((header) => `<Cell><Data ss:Type="String">${escape(header)}</Data></Cell>`).join("")}</Row>`;
  const body = rows
    .map((row) => {
      const cells = headers
        .map((header) => {
          const value = row[header] ?? "";
          const type = typeof value === "number" ? "Number" : "String";
          return `<Cell><Data ss:Type="${type}">${escape(value)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");
  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="${escape(sheetName)}">
  <Table>${headerRow}${body || '<Row><Cell><Data ss:Type="String">empty</Data></Cell></Row>'}</Table>
 </Worksheet>
</Workbook>`;
}

export function toSimplePdf(title: string, lines: string[]) {
  const escapePdf = (value: string) => value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const contentLines = [title, "", ...lines].flatMap((line) => {
    const safe = escapePdf(line);
    return safe.length > 90 ? [safe.slice(0, 90), safe.slice(90, 180)] : [safe];
  });
  const commands = contentLines
    .slice(0, 48)
    .map((line, index) => {
      const size = index === 0 ? 14 : 10;
      const y = 800 - index * 14;
      return `BT /F1 ${size} Tf 40 ${y} Td (${line}) Tj ET`;
    })
    .join("\n");
  const stream = `${commands}\n`;
  const objects = [
    "1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj",
    "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj",
    "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj",
    `4 0 obj<< /Length ${Buffer.byteLength(stream, "utf8")} >>stream\n${stream}endstream endobj`,
    "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${object}\n`;
  }
  const xref = offsets.length - 1;
  const startxref = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${xref + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= xref; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer<< /Size ${xref + 1} /Root 1 0 R >>\nstartxref\n${startxref}\n%%EOF`;
  return pdf;
}
