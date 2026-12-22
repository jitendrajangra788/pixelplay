"use server";

import { revalidatePath, updateTag } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { createAdminNotification } from "@/lib/admin-notifications";
import { prisma } from "@/lib/db";
import { sendLowStockAlert } from "@/lib/mail";
import { notifyRestock } from "@/lib/restock-notify";
import { inventoryAdjustSchema } from "@/lib/validators";
import { checked } from "@/lib/utils";

export async function adjustInventory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("inventory:write");
  const parsed = inventoryAdjustSchema.safeParse({
    id: formData.get("id"),
    stockQty: String(formData.get("stockQty") ?? ""),
    lowStockAt: String(formData.get("lowStockAt") ?? ""),
    trackInventory: checked(formData, "trackInventory"),
    allowBackorder: checked(formData, "allowBackorder"),
    price: formData.has("price") ? String(formData.get("price") ?? "") : undefined,
  });
  if (!parsed.success) return fail("Check the inventory fields.", fieldErrors(parsed.error.issues));

  const existing = await prisma.puzzle.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, slug: true, name: true, stockQty: true, trackInventory: true },
  });
  if (!existing) return fail("That product no longer exists.");

  const newQty = Number(parsed.data.stockQty);
  const wasInStock = !existing.trackInventory || existing.stockQty > 0;
  const isInStockNow = !parsed.data.trackInventory || newQty > 0;

  await prisma.puzzle.update({
    where: { id: parsed.data.id },
    data: {
      stockQty: newQty,
      lowStockAt: Number(parsed.data.lowStockAt),
      trackInventory: parsed.data.trackInventory,
      allowBackorder: parsed.data.allowBackorder,
      ...(parsed.data.price ? { priceCents: Math.round(Number(parsed.data.price) * 100) } : {}),
    },
  });

  // Just came back in stock (or tracking switched off) → email the waitlist.
  if (!wasInStock && isInStockNow) {
    await notifyRestock(existing.id).catch(() => undefined);
  }
  // Crossed into low stock → admin alert + email to the notify inbox.
  const crossedLow =
    parsed.data.trackInventory && existing.trackInventory && existing.stockQty > Number(parsed.data.lowStockAt) && newQty <= Number(parsed.data.lowStockAt);
  if (crossedLow) {
    await createAdminNotification({
      type: "inventory.low",
      title: `Low stock: ${existing.name}`,
      body: `${newQty} left (threshold ${parsed.data.lowStockAt}).`,
      href: "/admin/inventory",
      entityId: existing.id,
    }).catch(() => undefined);
    await sendLowStockAlert({
      name: existing.name,
      stockQty: newQty,
      lowStockAt: Number(parsed.data.lowStockAt),
    }).catch(() => undefined);
  }

  await logAudit({
    actor,
    action: "inventory.adjust",
    entityType: "Puzzle",
    entityId: existing.id,
    meta: {
      stockQty: Number(parsed.data.stockQty),
      trackInventory: parsed.data.trackInventory,
      ...(parsed.data.price ? { price: Number(parsed.data.price) } : {}),
    },
  });

  updateTag("home");
  revalidatePath("/puzzles");
  revalidatePath(`/puzzles/${existing.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/puzzles");
  return { ok: true, message: "Inventory updated." };
}
