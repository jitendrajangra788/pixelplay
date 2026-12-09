"use server";

import { revalidatePath } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { formatTags } from "@/lib/admin-customers";
import { prisma } from "@/lib/db";
import { customerDisabledSchema, customerNoteSchema, customerTagsSchema } from "@/lib/validators";
import { checked } from "@/lib/utils";

function revalidateCustomer(id: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
}

export async function updateCustomerNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("customers:manage");
  const parsed = customerNoteSchema.safeParse({
    id: formData.get("id"),
    adminNote: formData.get("adminNote") ?? "",
  });
  if (!parsed.success) return fail("Check the note field.", fieldErrors(parsed.error.issues));

  const existing = await prisma.user.findUnique({ where: { id: parsed.data.id }, select: { id: true } });
  if (!existing) return fail("That customer no longer exists.");

  await prisma.user.update({
    where: { id: existing.id },
    data: { adminNote: parsed.data.adminNote ?? "" },
  });
  await logAudit({ actor, action: "customer.note", entityType: "User", entityId: existing.id });
  revalidateCustomer(existing.id);
  return { ok: true, message: "Note saved." };
}

export async function updateCustomerTags(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("customers:manage");
  const parsed = customerTagsSchema.safeParse({
    id: formData.get("id"),
    tags: formData.get("tags") ?? "",
  });
  if (!parsed.success) return fail("Check the tags field.", fieldErrors(parsed.error.issues));

  const existing = await prisma.user.findUnique({ where: { id: parsed.data.id }, select: { id: true } });
  if (!existing) return fail("That customer no longer exists.");

  const tags = formatTags(parsed.data.tags ?? "");
  await prisma.user.update({
    where: { id: existing.id },
    data: { tags },
  });
  await logAudit({ actor, action: "customer.tags", entityType: "User", entityId: existing.id, meta: { tags } });
  revalidateCustomer(existing.id);
  return { ok: true, message: "Tags saved." };
}

export async function setCustomerDisabled(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("customers:manage");
  const parsed = customerDisabledSchema.safeParse({
    id: formData.get("id"),
    disabled: checked(formData, "disabled"),
  });
  if (!parsed.success) return fail("Could not update account status.", fieldErrors(parsed.error.issues));

  const existing = await prisma.user.findUnique({ where: { id: parsed.data.id }, select: { id: true, email: true } });
  if (!existing) return fail("That customer no longer exists.");

  await prisma.user.update({
    where: { id: existing.id },
    data: { disabled: parsed.data.disabled },
  });
  await logAudit({
    actor,
    action: parsed.data.disabled ? "customer.disable" : "customer.enable",
    entityType: "User",
    entityId: existing.id,
    meta: { email: existing.email },
  });
  revalidateCustomer(existing.id);
  return { ok: true, message: parsed.data.disabled ? "Account disabled." : "Account enabled." };
}
