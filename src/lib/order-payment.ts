import "server-only";

import { revalidatePath, updateTag } from "next/cache";
import { notifyPaidOrder } from "@/lib/admin-notifications";
import { prisma } from "@/lib/db";
import { notifyCustomerOrderStatus } from "@/lib/customer-notify";
import { evaluatePromo, incrementPromoUsage } from "@/lib/promos";

export type CompletePaidResult =
  | { ok: true; accessToken: string; alreadyPaid: boolean }
  | { ok: false; reason: "not_found" | "not_pending" | "stock" | "promo"; message: string; name?: string };

/**
 * Single place that turns a pending order into a paid order:
 * stock decrement (atomic), promo usage, admin alert, customer email.
 * Used by the demo gateway, Razorpay verify, and the Razorpay webhook.
 * Idempotent — webhook retries after a successful verify are safe.
 */
export async function completePaidOrder(input: {
  orderId: string;
  method: string;
  brand: string;
  last4: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}): Promise<CompletePaidResult> {
  const order = await prisma.shopOrder.findUnique({
    where: { id: input.orderId },
    include: { items: { select: { puzzleId: true, quantity: true, title: true, priceCents: true } } },
  });
  if (!order) return { ok: false, reason: "not_found", message: "This checkout expired. Start again from the cart." };
  if (order.status === "paid") {
    return { ok: true, accessToken: order.accessToken, alreadyPaid: true };
  }
  if (order.status !== "pending") {
    return { ok: false, reason: "not_pending", message: "This checkout can no longer be paid. Start again from the cart." };
  }

  const puzzleIds = [...new Set(order.items.map((item) => item.puzzleId).filter(Boolean))] as string[];
  const stockRows = puzzleIds.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: puzzleIds } },
        select: { id: true, name: true, trackInventory: true, stockQty: true, allowBackorder: true },
      })
    : [];
  const stockMap = new Map(stockRows.map((row) => [row.id, row]));
  for (const item of order.items) {
    if (!item.puzzleId) continue;
    const puzzle = stockMap.get(item.puzzleId);
    if (!puzzle?.trackInventory) continue;
    if (puzzle.stockQty < item.quantity && !puzzle.allowBackorder) {
      return { ok: false, reason: "stock", message: `${puzzle.name} is out of stock. Update your cart and try again.`, name: puzzle.name };
    }
  }

  if (order.promoCode) {
    const itemsSubtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
    const promo = await evaluatePromo({
      code: order.promoCode,
      subtotalCents: Math.max(0, itemsSubtotal - order.bundleDiscountCents),
      email: order.email,
      excludeOrderId: order.id,
    });
    if (!promo.ok) return { ok: false, reason: "promo", message: promo.message };
  }

  const paid = await prisma.$transaction(async (tx) => {
    const claimed = await tx.shopOrder.updateMany({
      where: { id: order.id, status: "pending" },
      data: {
        status: "paid",
        paymentMethod: input.method,
        paymentBrand: (input.brand || "Online").slice(0, 40),
        paymentLast4: (input.last4 || "----").slice(0, 8),
        razorpayOrderId: input.razorpayOrderId ?? order.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId ?? order.razorpayPaymentId,
        paidAt: new Date(),
      },
    });
    if (claimed.count !== 1) return { ok: false as const, reason: "claimed" as const };

    for (const item of order.items) {
      if (!item.puzzleId) continue;
      const puzzle = stockMap.get(item.puzzleId);
      if (!puzzle?.trackInventory) continue;
      if (puzzle.allowBackorder) {
        await tx.puzzle.update({ where: { id: item.puzzleId }, data: { stockQty: { decrement: item.quantity } } });
        continue;
      }
      const decremented = await tx.puzzle.updateMany({
        where: { id: item.puzzleId, stockQty: { gte: item.quantity } },
        data: { stockQty: { decrement: item.quantity } },
      });
      if (decremented.count !== 1) throw new Error(`STOCK:${puzzle.name}`);
    }
    return { ok: true as const };
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message.startsWith("STOCK:")) {
      return { ok: false as const, reason: "stock" as const, name: error.message.slice(6) };
    }
    throw error;
  });

  if (!paid.ok) {
    if (paid.reason === "stock") {
      return { ok: false, reason: "stock", message: `${paid.name} is out of stock. Update your cart and try again.`, name: paid.name };
    }
    const again = await prisma.shopOrder.findUnique({ where: { id: order.id }, select: { status: true, accessToken: true } });
    if (again?.status === "paid") return { ok: true, accessToken: again.accessToken, alreadyPaid: true };
    return { ok: false, reason: "not_pending", message: "This checkout was already processed. Check your confirmation email or cart." };
  }

  if (order.promoCode) await incrementPromoUsage(order.promoCode).catch(() => undefined);
  await notifyPaidOrder({
    id: order.id,
    email: order.email,
    totalCents: order.totalCents,
    shippingName: order.shippingName,
  }).catch(() => undefined);
  await notifyCustomerOrderStatus(order.id, "paid").catch(() => undefined);

  try {
    updateTag("home");
    revalidatePath("/puzzles");
    revalidatePath("/admin");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/orders");
    revalidatePath(`/checkout/confirmation/${order.accessToken}`);
  } catch {
    /* revalidation is best-effort outside server actions */
  }

  return { ok: true, accessToken: order.accessToken, alreadyPaid: false };
}
