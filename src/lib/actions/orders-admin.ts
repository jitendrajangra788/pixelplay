"use server";

import { revalidatePath } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { makeTrackingCode, normalizeStatus } from "@/lib/order-tracking";
import { orderStatusSchema } from "@/lib/validators";

export async function updateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = orderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return fail("Choose a valid status.", fieldErrors(parsed.error.issues));

  const order = await prisma.shopOrder.findUnique({ where: { id: parsed.data.orderId } });
  if (!order) return fail("That order no longer exists.");

  const status = normalizeStatus(parsed.data.status);
  const now = new Date();
  const data: {
    status: string;
    trackingCode?: string;
    paidAt?: Date | null;
    packedAt?: Date | null;
    shippedAt?: Date | null;
    deliveredAt?: Date | null;
  } = { status };

  if (status === "paid") data.paidAt = order.paidAt ?? now;
  if (status === "packing") {
    data.paidAt = order.paidAt ?? now;
    data.packedAt = now;
  }
  if (status === "shipped") {
    data.paidAt = order.paidAt ?? now;
    data.packedAt = order.packedAt ?? now;
    data.shippedAt = now;
    data.trackingCode = order.trackingCode || makeTrackingCode();
  }
  if (status === "delivered") {
    data.paidAt = order.paidAt ?? now;
    data.packedAt = order.packedAt ?? now;
    data.shippedAt = order.shippedAt ?? now;
    data.deliveredAt = now;
    data.trackingCode = order.trackingCode || makeTrackingCode();
  }

  await prisma.shopOrder.update({ where: { id: order.id }, data });
  revalidatePath("/admin/orders");
  revalidatePath("/account");
  revalidatePath(`/account/orders/${order.id}`);
  return { ok: true, message: `Order marked ${status}.` };
}
