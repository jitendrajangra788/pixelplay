import { NextResponse, type NextRequest } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { can } from "@/lib/permissions";

export const runtime = "nodejs";

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  const actor = await getAdminActor();
  if (!actor || !can(actor.role, "orders:manage")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ids = (request.nextUrl.searchParams.get("ids") ?? "").split(",").map((id) => id.trim()).filter(Boolean).slice(0, 500);
  const orders = await prisma.shopOrder.findMany({
    where: ids.length ? { id: { in: ids } } : {},
    include: { items: { select: { title: true, quantity: true } } },
    orderBy: { createdAt: "desc" },
    take: ids.length ? undefined : 2000,
  });

  const header = [
    "order", "date", "status", "name", "email", "phone", "address1", "address2", "city", "state", "pincode",
    "items", "total", "refunded", "payment", "carrier", "tracking",
  ];
  const lines = [header.join(",")];
  for (const order of orders) {
    lines.push(
      [
        orderCode(order.id),
        order.createdAt.toISOString().slice(0, 10),
        statusLabel(order.status),
        order.shippingName,
        order.email,
        order.phone,
        order.address1,
        order.address2,
        order.city,
        order.region,
        order.postalCode,
        order.items.map((item) => `${item.quantity}x ${item.title}`).join("; "),
        (order.totalCents / 100).toFixed(2),
        (order.refundedCents / 100).toFixed(2),
        order.paymentMethod,
        order.carrier,
        order.trackingCode,
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="a3iq-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
