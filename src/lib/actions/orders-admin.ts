"use server";

import { revalidatePath, updateTag } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission, type AdminActor } from "@/lib/auth";
import { notifyCustomerOrderStatus, type NotifyResult } from "@/lib/customer-notify";
import { prisma } from "@/lib/db";
import { markOrderAlertsRead } from "@/lib/admin-notifications";
import { sendOrderShippedEmail, sendRefundEmail } from "@/lib/mail";
import { getRazorpayConfig, refundRazorpayPayment } from "@/lib/razorpay";
import { makeTrackingCode, normalizeStatus, orderCode, statusLabel, type OrderStatus } from "@/lib/order-tracking";
import {
  assignShiprocketAwb,
  createShiprocketOrder,
  generateShiprocketLabel,
  requestShiprocketPickup,
  shiprocketConfigured,
  shiprocketTrackingUrl,
  trackShiprocketAwb,
} from "@/lib/shiprocket";
import { orderNoteSchema, orderStatusSchema, orderTrackingSchema } from "@/lib/validators";
import { checked, formatMoney } from "@/lib/utils";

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

type StatusChange = { status: OrderStatus; restocked: boolean; notified: NotifyResult | null };

async function applyOrderStatus(
  actor: AdminActor,
  orderId: string,
  nextStatus: string,
  opts: { restock: boolean; notify: boolean },
): Promise<StatusChange | null> {
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return null;

  const status = normalizeStatus(nextStatus);
  const previous = normalizeStatus(order.status);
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
  } else {
    const rank = ["pending", "paid", "packing", "shipped", "delivered"].indexOf(status);
    if (rank < 2) data.packedAt = null;
    if (rank < 3) data.shippedAt = null;
    if (rank < 4) data.deliveredAt = null;
    data.cancelledAt = null;
  }

  const shouldRestock =
    status === "cancelled" &&
    opts.restock &&
    !order.restocked &&
    ["paid", "packing", "shipped", "delivered"].includes(previous);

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

  const notified =
    opts.notify && status !== previous && status !== "pending"
      ? await notifyCustomerOrderStatus(order.id, status).catch(() => null)
      : null;

  revalidateOrder(order.id, { catalog: shouldRestock });
  return { status, restocked: shouldRestock, notified };
}

function notifySuffix(notified: NotifyResult | null) {
  if (!notified) return "";
  const channels = [notified.email ? "email" : "", notified.whatsapp ? "WhatsApp" : ""].filter(Boolean);
  return channels.length ? ` Customer notified by ${channels.join(" + ")}.` : "";
}

export async function updateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const parsed = orderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    restock: checked(formData, "restock"),
  });
  if (!parsed.success) return fail("Choose a valid status.", fieldErrors(parsed.error.issues));

  const change = await applyOrderStatus(actor, parsed.data.orderId, parsed.data.status, {
    restock: Boolean(parsed.data.restock),
    notify: formData.get("notify") !== "off",
  });
  if (!change) return fail("That order no longer exists.");
  const { status } = change;

  let message = `Order marked ${statusLabel(status)}.`;
  if (change.restocked) message = "Order cancelled and inventory restocked.";
  else if (status === "delivered") message = "Order completed — marked delivered.";
  else if (status === "packing") message = "Packing started.";
  else if (status === "shipped") message = "Order marked shipped — tracking ready.";
  else if (status === "paid") message = "Payment confirmed.";

  return { ok: true, message: message + notifySuffix(change.notified) };
}

const BULK_STATUSES = ["packing", "shipped", "delivered", "cancelled"] as const;

export async function bulkUpdateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const ids = [...new Set(formData.getAll("ids").map(String).filter(Boolean))].slice(0, 100);
  const status = String(formData.get("status") ?? "");
  if (!ids.length) return fail("Select at least one order.");
  if (!(BULK_STATUSES as readonly string[]).includes(status)) return fail("Choose what to do with the selected orders.");

  const notify = formData.get("notify") !== "off";
  let changed = 0;
  let emailed = 0;
  let skipped = 0;
  for (const id of ids) {
    const order = await prisma.shopOrder.findUnique({ where: { id }, select: { status: true } });
    const current = order ? normalizeStatus(order.status) : null;
    if (!current || current === status || (status !== "cancelled" && (current === "pending" || current === "cancelled"))) {
      skipped += 1;
      continue;
    }
    const change = await applyOrderStatus(actor, id, status, { restock: status === "cancelled", notify });
    if (!change) {
      skipped += 1;
      continue;
    }
    changed += 1;
    if (change.notified?.email || change.notified?.whatsapp) emailed += 1;
  }

  const parts = [`${changed} order${changed === 1 ? "" : "s"} marked ${statusLabel(status)}.`];
  if (emailed) parts.push(`${emailed} customer${emailed === 1 ? "" : "s"} notified.`);
  if (skipped) parts.push(`${skipped} skipped (unpaid or already there).`);
  return { ok: changed > 0, message: parts.join(" ") };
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

export async function refundOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  const orderId = String(formData.get("orderId") ?? "");
  const amountRupees = Number(String(formData.get("amount") ?? "").replace(/[^\d.]/g, ""));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200);
  const cancel = checked(formData, "cancel");

  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return fail("That order no longer exists.");
  if (!order.paidAt) return fail("This order was never paid, so there is nothing to refund.");

  const refundable = order.totalCents - order.refundedCents;
  const amountCents = Math.round(amountRupees * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return fail("Enter a refund amount.", { amount: "Enter an amount greater than zero." });
  }
  if (amountCents > refundable) {
    return fail("That is more than the amount left to refund.", {
      amount: `Maximum ${formatMoney(refundable)}.`,
    });
  }

  let refundId = "manual";
  const config = await getRazorpayConfig();
  if (order.razorpayPaymentId && config.live) {
    try {
      const refund = await refundRazorpayPayment({
        config,
        paymentId: order.razorpayPaymentId,
        amountCents,
        notes: { order: order.id, reason },
      });
      refundId = refund.id;
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Razorpay refund failed.");
    }
  }

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      refundedCents: { increment: amountCents },
      refundId,
      refundNote: reason,
      refundedAt: new Date(),
    },
  });

  await logAudit({
    actor,
    action: "order.refund",
    entityType: "ShopOrder",
    entityId: order.id,
    meta: { amountCents, refundId, reason },
  });

  if (cancel && normalizeStatus(order.status) !== "cancelled") {
    await applyOrderStatus(actor, order.id, "cancelled", { restock: true, notify: false });
  }
  await sendRefundEmail({ ...order, refundCents: amountCents }).catch(() => undefined);
  revalidateOrder(order.id, { catalog: cancel });

  const via = refundId === "manual" ? "Recorded as a manual refund (send the money yourself)." : `Razorpay refund ${refundId} created.`;
  return { ok: true, message: `${formatMoney(amountCents)} refunded. ${via}` };
}

export async function shipWithShiprocket(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  if (!shiprocketConfigured()) return fail("Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD to the server .env first.");
  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { items: { select: { title: true, quantity: true, priceCents: true, puzzleId: true } } },
  });
  if (!order) return fail("That order no longer exists.");
  const current = normalizeStatus(order.status);
  if (current !== "paid" && current !== "packing") return fail("Only paid or packing orders can be shipped.");

  const puzzleIds = order.items.map((item) => item.puzzleId).filter(Boolean) as string[];
  const puzzles = puzzleIds.length
    ? await prisma.puzzle.findMany({ where: { id: { in: puzzleIds } }, select: { id: true, sku: true, weightGrams: true } })
    : [];
  const puzzleMap = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  const weightGrams = order.items.reduce((sum, item) => {
    const grams = (item.puzzleId && puzzleMap.get(item.puzzleId)?.weightGrams) || 400;
    return sum + grams * item.quantity;
  }, 0);

  try {
    let shipmentId = order.shiprocketShipmentId;
    let shiprocketOrderId = order.shiprocketOrderId;
    if (!shipmentId) {
      const created = await createShiprocketOrder({
        id: order.id,
        code: orderCode(order.id),
        createdAt: order.createdAt,
        name: order.shippingName,
        email: order.email,
        phone: order.phone,
        address1: order.address1,
        address2: order.address2,
        city: order.city,
        region: order.region,
        postalCode: order.postalCode,
        country: order.country,
        subTotalCents: order.totalCents,
        weightGrams,
        items: order.items.map((item) => ({
          name: item.title,
          sku: (item.puzzleId && puzzleMap.get(item.puzzleId)?.sku) || (item.puzzleId ?? item.title).slice(-12),
          units: item.quantity,
          priceCents: item.priceCents,
        })),
      });
      shipmentId = created.shipmentId;
      shiprocketOrderId = created.orderId;
      await prisma.shopOrder.update({
        where: { id: order.id },
        data: { shiprocketShipmentId: shipmentId, shiprocketOrderId },
      });
    }

    const { awb, courier } = await assignShiprocketAwb(shipmentId);
    const labelUrl = await generateShiprocketLabel(shipmentId).catch(() => "");
    await requestShiprocketPickup(shipmentId).catch(() => undefined);

    await prisma.shopOrder.update({
      where: { id: order.id },
      data: { trackingCode: awb, carrier: courier, trackingUrl: shiprocketTrackingUrl(awb), labelUrl },
    });
    await logAudit({ actor, action: "order.shiprocket", entityType: "ShopOrder", entityId: order.id, meta: { awb, courier } });
    const change = await applyOrderStatus(actor, order.id, "shipped", { restock: false, notify: true });
    return { ok: true, message: `Shipped with ${courier} · AWB ${awb}. Pickup requested.${notifySuffix(change?.notified ?? null)}` };
  } catch (error) {
    revalidateOrder(order.id);
    return fail(error instanceof Error ? error.message : "Shiprocket request failed.");
  }
}

export async function syncShiprocketTracking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("orders:manage");
  if (!shiprocketConfigured()) return fail("Shiprocket is not configured.");
  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId }, select: { id: true, status: true, trackingCode: true } });
  if (!order?.trackingCode) return fail("This order has no AWB yet.");
  try {
    const tracking = await trackShiprocketAwb(order.trackingCode);
    if (tracking.delivered && normalizeStatus(order.status) === "shipped") {
      await applyOrderStatus(actor, order.id, "delivered", { restock: false, notify: true });
      return { ok: true, message: "Courier reports delivered — order marked Delivered." };
    }
    return { ok: true, message: `Courier status: ${tracking.status}.` };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not fetch tracking.");
  }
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
