import "server-only";

import { prisma } from "@/lib/db";
import { makeTrackingCode, normalizeStatus } from "@/lib/order-tracking";

/** Demo-friendly progress so paid orders move through packing → shipped → delivered over time. */
export async function syncOrderProgress(userId: string) {
  const orders = await prisma.shopOrder.findMany({
    where: {
      userId,
      autoProgress: true,
      status: { in: ["paid", "packing", "shipped"] },
    },
    select: {
      id: true,
      status: true,
      trackingCode: true,
      paidAt: true,
      packedAt: true,
      shippedAt: true,
      createdAt: true,
    },
  });

  const now = Date.now();
  await Promise.all(
    orders.map(async (order) => {
      const paidAt = (order.paidAt ?? order.createdAt).getTime();
      const ageMinutes = (now - paidAt) / 60000;
      const status = normalizeStatus(order.status);

      if (status === "paid" && ageMinutes >= 0) {
        await prisma.shopOrder.update({
          where: { id: order.id },
          data: { status: "packing", packedAt: order.packedAt ?? new Date(), paidAt: order.paidAt ?? order.createdAt },
        });
        return;
      }

      if ((status === "paid" || status === "packing") && ageMinutes >= 2) {
        await prisma.shopOrder.update({
          where: { id: order.id },
          data: {
            status: "shipped",
            packedAt: order.packedAt ?? new Date(paidAt + 60_000),
            shippedAt: order.shippedAt ?? new Date(),
            trackingCode: order.trackingCode || makeTrackingCode(),
            paidAt: order.paidAt ?? order.createdAt,
          },
        });
        return;
      }

      if (status === "shipped" && ageMinutes >= 5) {
        await prisma.shopOrder.update({
          where: { id: order.id },
          data: {
            status: "delivered",
            deliveredAt: new Date(),
            shippedAt: order.shippedAt ?? new Date(paidAt + 120_000),
            packedAt: order.packedAt ?? new Date(paidAt + 60_000),
            trackingCode: order.trackingCode || makeTrackingCode(),
          },
        });
      }
    }),
  );
}

export async function getAccountOrders(userId: string, email: string) {
  await prisma.shopOrder.updateMany({
    where: { email: email.toLowerCase(), userId: null },
    data: { userId },
  });
  await syncOrderProgress(userId);

  return prisma.shopOrder.findMany({
    where: { OR: [{ userId }, { email: email.toLowerCase() }] },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function getAccountOrder(userId: string, email: string, orderId: string) {
  await syncOrderProgress(userId);
  return prisma.shopOrder.findFirst({
    where: {
      id: orderId,
      OR: [{ userId }, { email: email.toLowerCase() }],
    },
    include: { items: true },
  });
}
