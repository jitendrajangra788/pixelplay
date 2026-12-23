import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { can, type AdminRole } from "@/lib/permissions";

function alertTypesFor(role: AdminRole) {
  const types: string[] = [];
  if (can(role, "orders:manage")) types.push("order.paid");
  if (can(role, "content:write")) types.push("enquiry.new");
  if (can(role, "inventory:write") || can(role, "catalog:write")) types.push("restock.notified", "inventory.low");
  return types;
}

export async function GET() {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canOrders = can(actor.role, "orders:manage");
  const canEnquiries = can(actor.role, "content:write");
  const types = alertTypesFor(actor.role);
  const [unreadOrders, unreadEnquiries, latest, newestPaid] = await Promise.all([
    canOrders
      ? prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } })
      : Promise.resolve(0),
    canEnquiries ? prisma.enquiry.count({ where: { read: false } }) : Promise.resolve(0),
    prisma.adminNotification.findMany({
      where: { type: { in: types } },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        href: true,
        readAt: true,
        createdAt: true,
      },
    }),
    canOrders
      ? prisma.adminNotification.findFirst({
          where: { type: "order.paid", readAt: null },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            type: true,
            title: true,
            body: true,
            href: true,
            readAt: true,
            createdAt: true,
          },
        })
      : Promise.resolve(null),
  ]);

  const items = [...latest];
  if (newestPaid && !items.some((row) => row.id === newestPaid.id)) {
    items.unshift(newestPaid);
  }

  return NextResponse.json({
    unreadOrders,
    unreadEnquiries,
    unreadTotal: unreadOrders + unreadEnquiries,
    newestPaidOrderId: newestPaid?.id ?? null,
    items,
  });
}

export async function POST(request: Request) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { ids?: string[]; all?: boolean; type?: string };
  const now = new Date();
  const types = alertTypesFor(actor.role);

  if (body.all) {
    const type = body.type;
    if (type && !types.includes(type)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    await prisma.adminNotification.updateMany({
      where: {
        readAt: null,
        type: type ? type : { in: types },
      },
      data: { readAt: now },
    });
    if ((!type || type === "enquiry.new") && types.includes("enquiry.new")) {
      await prisma.enquiry.updateMany({ where: { read: false }, data: { read: true } });
    }
  } else if (Array.isArray(body.ids) && body.ids.length) {
    const ids = body.ids.filter((id) => typeof id === "string").slice(0, 40);
    const rows = await prisma.adminNotification.findMany({
      where: { id: { in: ids }, type: { in: types } },
      select: { id: true, type: true, entityId: true },
    });
    await prisma.adminNotification.updateMany({
      where: { id: { in: rows.map((row) => row.id) }, readAt: null },
      data: { readAt: now },
    });
    const enquiryIds = rows.filter((row) => row.type === "enquiry.new" && row.entityId).map((row) => row.entityId);
    if (enquiryIds.length) {
      await prisma.enquiry.updateMany({ where: { id: { in: enquiryIds }, read: false }, data: { read: true } });
    }
  }

  return NextResponse.json({ ok: true });
}
