"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { parsePublishAt } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import { parsePromoType } from "@/lib/promos";
import { checked, dollarsToCents } from "@/lib/utils";
import { promoSchema } from "@/lib/validators";

function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

async function readPromo(formData: FormData) {
  const parsed = promoSchema.safeParse({
    code: formData.get("code"),
    label: formData.get("label") ?? "",
    type: formData.get("type") ?? "percent",
    percentOff: String(formData.get("percentOff") ?? ""),
    amount: String(formData.get("amount") ?? ""),
    minSubtotal: String(formData.get("minSubtotal") ?? ""),
    usageLimit: String(formData.get("usageLimit") ?? ""),
    oncePerEmail: checked(formData, "oncePerEmail"),
    active: checked(formData, "active"),
    startsAt: String(formData.get("startsAt") ?? ""),
    endsAt: String(formData.get("endsAt") ?? ""),
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };

  const type = parsePromoType(parsed.data.type);
  if (type === "percent" && !parsed.data.percentOff) {
    return { ok: false as const, state: fail("Enter a percent off.", { percentOff: "Required for percent codes." }) };
  }
  if (type === "fixed" && !parsed.data.amount) {
    return { ok: false as const, state: fail("Enter a fixed discount amount.", { amount: "Required for fixed codes." }) };
  }

  const startsRaw = (parsed.data.startsAt ?? "").trim();
  const endsRaw = (parsed.data.endsAt ?? "").trim();
  const startsAt = startsRaw ? parsePublishAt(startsRaw) : null;
  const endsAt = endsRaw ? parsePublishAt(endsRaw) : null;
  if (startsRaw && !startsAt) return { ok: false as const, state: fail("Invalid start date.", { startsAt: "Use a valid date and time." }) };
  if (endsRaw && !endsAt) return { ok: false as const, state: fail("Invalid end date.", { endsAt: "Use a valid date and time." }) };
  if (startsAt && endsAt && endsAt < startsAt) {
    return { ok: false as const, state: fail("End date must be after the start date.", { endsAt: "Must be after start." }) };
  }

  return {
    ok: true as const,
    data: {
      code: normalizeCode(parsed.data.code),
      label: parsed.data.label ?? "",
      type,
      percentOff: type === "percent" ? Number(parsed.data.percentOff) : 0,
      amountCents: type === "fixed" ? dollarsToCents(parsed.data.amount || "0") : 0,
      minSubtotalCents: parsed.data.minSubtotal ? dollarsToCents(parsed.data.minSubtotal) : 0,
      usageLimit: parsed.data.usageLimit ? Number(parsed.data.usageLimit) : null,
      oncePerEmail: parsed.data.oncePerEmail,
      active: parsed.data.active,
      startsAt,
      endsAt,
    },
  };
}

export async function createPromo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("promos:manage");
  const result = await readPromo(formData);
  if (!result.ok) return result.state;
  const existing = await prisma.promoCode.findUnique({ where: { code: result.data.code }, select: { id: true } });
  if (existing) return fail("That code already exists.", { code: "Choose another code." });
  const created = await prisma.promoCode.create({ data: result.data });
  await logAudit({ actor, action: "promo.create", entityType: "PromoCode", entityId: created.id, meta: { code: created.code } });
  revalidatePath("/admin/promos");
  redirect("/admin/promos");
}

export async function updatePromo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("promos:manage");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.promoCode.findUnique({ where: { id } });
  if (!existing) return fail("That promo no longer exists.");
  const result = await readPromo(formData);
  if (!result.ok) return result.state;
  const clash = await prisma.promoCode.findFirst({
    where: { code: result.data.code, id: { not: id } },
    select: { id: true },
  });
  if (clash) return fail("That code already exists.", { code: "Choose another code." });
  await prisma.promoCode.update({ where: { id }, data: result.data });
  await logAudit({ actor, action: "promo.update", entityType: "PromoCode", entityId: id, meta: { code: result.data.code } });
  revalidatePath("/admin/promos");
  revalidatePath(`/admin/promos/${id}/edit`);
  redirect("/admin/promos");
}

export async function deletePromo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("promos:manage");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.promoCode.findUnique({ where: { id }, select: { id: true, code: true } });
  await prisma.promoCode.delete({ where: { id } }).catch(() => null);
  if (existing) {
    await logAudit({ actor, action: "promo.delete", entityType: "PromoCode", entityId: existing.id, meta: { code: existing.code } });
  }
  revalidatePath("/admin/promos");
  redirect("/admin/promos");
}
