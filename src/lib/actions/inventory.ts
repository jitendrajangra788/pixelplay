"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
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
  });
  if (!parsed.success) return fail("Check the inventory fields.", fieldErrors(parsed.error.issues));

  const existing = await prisma.puzzle.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, slug: true },
  });
  if (!existing) return fail("That product no longer exists.");

  await prisma.puzzle.update({
    where: { id: parsed.data.id },
    data: {
      stockQty: Number(parsed.data.stockQty),
      lowStockAt: Number(parsed.data.lowStockAt),
      trackInventory: parsed.data.trackInventory,
      allowBackorder: parsed.data.allowBackorder,
    },
  });

  await logAudit({
    actor,
    action: "inventory.adjust",
    entityType: "Puzzle",
    entityId: existing.id,
    meta: {
      stockQty: Number(parsed.data.stockQty),
      trackInventory: parsed.data.trackInventory,
    },
  });

  revalidateTag("home", "max");
  revalidatePath("/puzzles");
  revalidatePath(`/puzzles/${existing.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/puzzles");
  return { ok: true, message: "Inventory updated." };
}
