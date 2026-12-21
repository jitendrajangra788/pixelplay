import { NextResponse } from "next/server";
import {
  buildReportFilter,
  getCategoryReport,
  getCustomerReport,
  getProductReport,
  getPromoReport,
  getSalesReport,
  toCsv,
  toExcelXml,
  toSimplePdf,
} from "@/lib/admin-reports";
import { getAdminActor } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { orderCode } from "@/lib/order-tracking";

export async function GET(request: Request) {
  const actor = await getAdminActor();
  if (!actor || !can(actor.role, "reports:view")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "orders";
  const format = (searchParams.get("format") || "csv").toLowerCase();
  const filter = buildReportFilter({
    range: searchParams.get("range"),
    from: searchParams.get("from"),
    to: searchParams.get("to"),
  });

  let rows: Array<Record<string, string | number>> = [];
  const filenameBase = `report-${type}-${filter.range}`;

  if (type === "orders") {
    const data = await getSalesReport(filter, 1, 5000);
    rows = data.recentOrders.map((order) => ({
      code: orderCode(order.id),
      email: order.email,
      customer: order.shippingName,
      status: order.status,
      subtotal: ((order.totalCents - order.shippingCents + order.discountCents) / 100).toFixed(2),
      discount: (order.discountCents / 100).toFixed(2),
      shipping: (order.shippingCents / 100).toFixed(2),
      total: (order.totalCents / 100).toFixed(2),
      promo: order.promoCode,
      payment: order.paymentMethod,
      createdAt: order.createdAt.toISOString(),
    }));
  } else if (type === "products") {
    const products = await getProductReport(filter, 1, 5000);
    rows = products.allProducts.map((row) => ({
      title: row.title,
      sku: row.sku,
      category: row.category,
      quantity: row.quantity,
      revenue: (row.revenueCents / 100).toFixed(2),
      cost: (row.costCents / 100).toFixed(2),
      margin: (row.marginCents / 100).toFixed(2),
    }));
  } else if (type === "categories") {
    const categories = await getCategoryReport(filter, 1, 5000);
    rows = categories.all.map((row) => ({
      category: row.name,
      quantity: row.quantity,
      revenue: (row.revenueCents / 100).toFixed(2),
    }));
  } else if (type === "promos") {
    const promos = await getPromoReport(filter, 1, 5000);
    rows = promos.allRangeOrders.map((row) => ({
      code: row.code,
      orders: row.orders,
      discount: (row.discountCents / 100).toFixed(2),
      revenue: (row.revenueCents / 100).toFixed(2),
    }));
  } else if (type === "customers") {
    const customers = await getCustomerReport(filter, 1, 5000);
    rows = customers.allTopSpenders.map((row) => ({
      email: row.email,
      name: row.name,
      orders: row.orders,
      spend: (row.spendCents / 100).toFixed(2),
    }));
  } else {
    return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  }

  if (format === "excel" || format === "xls") {
    const xml = toExcelXml(rows, type);
    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}.xls"`,
      },
    });
  }

  if (format === "pdf") {
    const headers = rows[0] ? Object.keys(rows[0]) : ["empty"];
    const lines = rows.slice(0, 40).map((row) => headers.map((key) => String(row[key] ?? "")).join(" | "));
    const pdf = toSimplePdf(`A3 IQ Puzzle · ${type} · ${filter.range}`, lines.length ? lines : ["No rows for this filter."]);
    return new NextResponse(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filenameBase}.pdf"`,
      },
    });
  }

  const csv = toCsv(rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
    },
  });
}
