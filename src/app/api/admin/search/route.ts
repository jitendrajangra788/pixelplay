import { NextResponse, type NextRequest } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { can } from "@/lib/permissions";
import { formatMoney } from "@/lib/utils";

export const runtime = "nodejs";

type Hit = { href: string; label: string; detail: string; section: string };

export async function GET(request: NextRequest) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ hits: [] });
  const contains = { contains: q, mode: "insensitive" as const };
  const code = q.replace(/^#/, "").toLowerCase();

  const [orders, products, customers] = await Promise.all([
    can(actor.role, "orders:manage")
      ? prisma.shopOrder.findMany({
          where: {
            OR: [
              ...(/^[a-z0-9]{4,8}$/.test(code) ? [{ id: { endsWith: code } }, { id: { contains: code } }] : []),
              { email: contains },
              { shippingName: contains },
              { phone: { contains: q.replace(/\s/g, "") } },
              { trackingCode: contains },
            ],
          },
          select: { id: true, shippingName: true, email: true, status: true, totalCents: true },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    can(actor.role, "catalog:write") || can(actor.role, "inventory:write")
      ? prisma.puzzle.findMany({
          where: { OR: [{ name: contains }, { sku: contains }, { slug: contains }] },
          select: { id: true, name: true, sku: true, stockQty: true, trackInventory: true, priceCents: true },
          take: 5,
        })
      : Promise.resolve([]),
    can(actor.role, "customers:manage")
      ? prisma.user.findMany({
          where: { OR: [{ name: contains }, { email: contains }, { phone: contains }] },
          select: { id: true, name: true, email: true },
          take: 4,
        })
      : Promise.resolve([]),
  ]);

  const hits: Hit[] = [
    ...orders.map((order) => ({
      href: `/admin/orders/${order.id}`,
      label: `#${orderCode(order.id)} · ${order.shippingName || order.email}`,
      detail: `${statusLabel(order.status)} · ${formatMoney(order.totalCents)}`,
      section: "Order",
    })),
    ...products.map((product) => ({
      href: `/admin/puzzles/${product.id}/edit`,
      label: product.name,
      detail: [formatMoney(product.priceCents), product.sku, product.trackInventory ? `${product.stockQty} in stock` : ""]
        .filter(Boolean)
        .join(" · "),
      section: "Product",
    })),
    ...customers.map((customer) => ({
      href: `/admin/customers/${customer.id}`,
      label: customer.name || customer.email,
      detail: customer.email,
      section: "Customer",
    })),
  ];
  return NextResponse.json({ hits });
}
