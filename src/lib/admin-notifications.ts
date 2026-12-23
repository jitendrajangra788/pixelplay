import "server-only";

import { prisma } from "@/lib/db";

export type AdminNotificationType = "order.paid" | "enquiry.new" | "restock.notified" | "inventory.low";

export async function createAdminNotification(input: {
  type: AdminNotificationType;
  title: string;
  body?: string;
  href: string;
  entityId?: string;
}) {
  return prisma.adminNotification.create({
    data: {
      type: input.type,
      title: input.title,
      body: input.body ?? "",
      href: input.href,
      entityId: input.entityId ?? "",
    },
  });
}

export async function notifyPaidOrder(order: {
  id: string;
  email: string;
  totalCents: number;
  shippingName: string;
}) {
  const code = order.id.slice(-8).toUpperCase();
  await createAdminNotification({
    type: "order.paid",
    title: `New order ${code}`,
    body: `${order.shippingName || order.email} · ₹${(order.totalCents / 100).toLocaleString("en-IN")}`,
    href: `/admin/orders/${order.id}`,
    entityId: order.id,
  });
}

export async function notifyNewEnquiry(enquiry: { id: string; name: string; subject: string }) {
  await createAdminNotification({
    type: "enquiry.new",
    title: `Enquiry from ${enquiry.name}`,
    body: enquiry.subject,
    href: `/admin/enquiries`,
    entityId: enquiry.id,
  });
}

/** Orders can be removed straight from the database; drop their alerts so links never 404. */
export async function pruneOrphanOrderAlerts() {
  const alerts = await prisma.adminNotification.findMany({
    where: { type: "order.paid" },
    select: { entityId: true },
    distinct: ["entityId"],
  });
  const ids = alerts.map((alert) => alert.entityId).filter(Boolean);
  if (!ids.length) return;
  const existing = await prisma.shopOrder.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const keep = new Set(existing.map((order) => order.id));
  const gone = ids.filter((id) => !keep.has(id));
  if (gone.length) {
    await prisma.adminNotification.deleteMany({ where: { type: "order.paid", entityId: { in: gone } } });
  }
}

/** Mark matching paid-order alerts read when an admin opens the order. */
export async function markOrderAlertsRead(orderId: string) {
  await prisma.adminNotification.updateMany({
    where: { type: "order.paid", entityId: orderId, readAt: null },
    data: { readAt: new Date() },
  });
}
