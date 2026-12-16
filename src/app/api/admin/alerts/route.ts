import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { can } from "@/lib/permissions";

export async function GET() {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canOrders = can(actor.role, "orders:manage");
  const [unreadOrders, unreadEnquiries, latest, newestPaid] = await Promise.all([
    canOrders
      ? prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } })
      : Promise.resolve(0),
    prisma.enquiry.count({ where: { read: false } }),
    prisma.adminNotification.findMany({
      where: canOrders ? undefined : { type: { not: "order.paid" } },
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

  if (body.all) {
    const type = body.type;
    await prisma.adminNotification.updateMany({
      where: {
        readAt: null,
        ...(type ? { type } : {}),
      },
      data: { readAt: now },
    });
    if (!type || type === "enquiry.new") {
      await prisma.enquiry.updateMany({ where: { read: false }, data: { read: true } });
    }
  } else if (Array.isArray(body.ids) && body.ids.length) {
    const ids = body.ids.slice(0, 40);
    const rows = await prisma.adminNotification.findMany({
      where: { id: { in: ids } },
      select: { id: true, type: true, entityId: true },
    });
    await prisma.adminNotification.updateMany({
      where: { id: { in: ids }, readAt: null },
      data: { readAt: now },
    });
    const enquiryIds = rows.filter((row) => row.type === "enquiry.new" && row.entityId).map((row) => row.entityId);
    if (enquiryIds.length) {
      await prisma.enquiry.updateMany({ where: { id: { in: enquiryIds }, read: false }, data: { read: true } });
    }
  }

  return NextResponse.json({ ok: true });
}
