"use server";

import { revalidatePath, updateTag } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { markOrderAlertsRead } from "@/lib/admin-notifications";
import { sendOrderShippedEmail } from "@/lib/mail";
import { makeTrackingCode, normalizeStatus, statusLabel } from "@/lib/order-tracking";
import { orderNoteSchema, orderStatusSchema, orderTrackingSchema } from "@/lib/validators";
import { checked } from "@/lib/utils";

function revalidateOrder(orderId: string, opts?: { catalog?: boolean }) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/admin/orders/${orderId}/slip`);
  revalidatePath(`/admin/orders/${orderId}/invoice`);
  revalidatePath("/account");
  revalidatePath(`/account/orders/${orderId}`);
  if (opts?.catalog) {
    updateTag("home");
    revalidatePath("/puzzles");
    revalidatePath("/admin/inventory");
  }
}

async function restockOrderItems(orderId: string) {
  const items = await prisma.shopOrderItem.findMany({
    where: { orderId, puzzleId: { not: null } },
    select: { puzzleId: true, quantity: true },
  });
  for (const item of items) {
    if (!item.puzzleId) continue;
    const puzzle = await prisma.puzzle.findUnique({
      where: { id: item.puzzleId },
      select: { id: true, trackInventory: true },
    });
    if (!puzzle?.trackInventory) continue;
    await prisma.puzzle.update({
      where: { id: puzzle.id },
      data: { stockQty: { increment: item.quantity } },
    });
  }
}

export async function updateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const parsed = orderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    restock: checked(formData, "restock"),
  });
  if (!parsed.success) return fail("Choose a valid status.", fieldErrors(parsed.error.issues));

  const order = await prisma.shopOrder.findUnique({ where: { id: parsed.data.orderId } });
  if (!order) return fail("That order no longer exists.");

  const status = normalizeStatus(parsed.data.status);
  const now = new Date();
  const data: {
    status: string;
    trackingCode?: string;
    autoProgress: boolean;
    paidAt?: Date | null;
    packedAt?: Date | null;
    shippedAt?: Date | null;
    deliveredAt?: Date | null;
    cancelledAt?: Date | null;
    restocked?: boolean;
  } = { status, autoProgress: false };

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
  if (status === "cancelled") {
    data.cancelledAt = order.cancelledAt ?? now;
  }

  const shouldRestock =
    status === "cancelled" &&
    parsed.data.restock &&
    !order.restocked &&
    ["paid", "packing", "shipped", "delivered"].includes(normalizeStatus(order.status));

  await prisma.$transaction(async (tx) => {
    if (shouldRestock) {
      const items = await tx.shopOrderItem.findMany({
        where: { orderId: order.id, puzzleId: { not: null } },
        select: { puzzleId: true, quantity: true },
      });
      for (const item of items) {
        if (!item.puzzleId) continue;
        const puzzle = await tx.puzzle.findUnique({
          where: { id: item.puzzleId },
          select: { id: true, trackInventory: true },
        });
        if (!puzzle?.trackInventory) continue;
        await tx.puzzle.update({
          where: { id: puzzle.id },
          data: { stockQty: { increment: item.quantity } },
        });
      }
      data.restocked = true;
    }
    await tx.shopOrder.update({ where: { id: order.id }, data });
  });

  await logAudit({
    actor,
    action: "order.status",
    entityType: "ShopOrder",
    entityId: order.id,
    meta: { status, restocked: shouldRestock },
  });

  if (status !== "pending") {
    await markOrderAlertsRead(order.id).catch(() => undefined);
  }

  // Customer gets a shipping email with tracking as soon as it ships.
  if (status === "shipped") {
    const fresh = await prisma.shopOrder.findUnique({ where: { id: order.id } });
    if (fresh) await sendOrderShippedEmail(fresh).catch(() => undefined);
  }

  revalidateOrder(order.id, { catalog: shouldRestock });

  let message = `Order marked ${statusLabel(status)}.`;
  if (shouldRestock) message = "Order cancelled and inventory restocked.";
  else if (status === "delivered") message = "Order completed — marked delivered.";
  else if (status === "packing") message = "Packing started.";
  else if (status === "shipped") message = "Order marked shipped — tracking ready.";
  else if (status === "paid") message = "Payment confirmed.";

  return { ok: true, message };
}

export async function updateOrderTracking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const parsed = orderTrackingSchema.safeParse({
    orderId: formData.get("orderId"),
    trackingCode: formData.get("trackingCode") ?? "",
    carrier: formData.get("carrier") ?? "",
    trackingUrl: formData.get("trackingUrl") ?? "",
  });
  if (!parsed.success) return fail("Check the tracking fields.", fieldErrors(parsed.error.issues));

  const trackingUrl = (parsed.data.trackingUrl ?? "").trim();
  if (trackingUrl) {
    try {
      const url = new URL(trackingUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad");
    } catch {
      return fail("Enter a valid tracking URL.", { trackingUrl: "Enter a valid http or https URL." });
    }
  }

  const order = await prisma.shopOrder.findUnique({ where: { id: parsed.data.orderId }, select: { id: true, status: true } });
  if (!order) return fail("That order no longer exists.");

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      trackingCode: parsed.data.trackingCode ?? "",
      carrier: parsed.data.carrier ?? "",
      trackingUrl,
      autoProgress: false,
    },
  });

  // If the order already shipped, email the customer the fresh tracking details.
  if (normalizeStatus(order.status) === "shipped" && (parsed.data.trackingCode || parsed.data.carrier)) {
    const fresh = await prisma.shopOrder.findUnique({ where: { id: order.id } });
    if (fresh) await sendOrderShippedEmail(fresh).catch(() => undefined);
  }

  await logAudit({
    actor,
    action: "order.tracking",
    entityType: "ShopOrder",
    entityId: order.id,
    meta: { trackingCode: parsed.data.trackingCode ?? "", carrier: parsed.data.carrier ?? "" },
  });
  revalidateOrder(order.id);
  return { ok: true, message: "Tracking updated." };
}

export async function updateOrderNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const parsed = orderNoteSchema.safeParse({
    orderId: formData.get("orderId"),
    adminNote: formData.get("adminNote") ?? "",
  });
  if (!parsed.success) return fail("Check the note field.", fieldErrors(parsed.error.issues));

  const order = await prisma.shopOrder.findUnique({ where: { id: parsed.data.orderId }, select: { id: true } });
  if (!order) return fail("That order no longer exists.");

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: { adminNote: parsed.data.adminNote ?? "" },
  });

  await logAudit({ actor, action: "order.note", entityType: "ShopOrder", entityId: order.id });
  revalidateOrder(order.id);
  return { ok: true, message: "Note saved." };
}

export async function restockCancelledOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return fail("That order no longer exists.");
  if (normalizeStatus(order.status) !== "cancelled") return fail("Only cancelled orders can be restocked here.");
  if (order.restocked) return fail("Inventory was already restocked for this order.");

  await restockOrderItems(order.id);
  await prisma.shopOrder.update({ where: { id: order.id }, data: { restocked: true } });
  await logAudit({ actor, action: "order.restock", entityType: "ShopOrder", entityId: order.id });
  revalidateOrder(order.id, { catalog: true });
  return { ok: true, message: "Inventory restocked." };
}
