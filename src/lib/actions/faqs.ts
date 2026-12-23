"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checked } from "@/lib/utils";
import { faqSchema } from "@/lib/validators";

function revalidateFaqs() {
  revalidatePath("/faq");
  revalidatePath("/admin/faqs");
  revalidatePath("/", "layout");
}

function readFaq(formData: FormData) {
  const parsed = faqSchema.safeParse({
    question: formData.get("question"),
    answer: formData.get("answer"),
    sortOrder: formData.get("sortOrder") || "0",
    active: checked(formData, "active"),
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };
  return { ok: true as const, data: parsed.data };
}

export async function createFaq(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const result = readFaq(formData);
  if (!result.ok) return result.state;
  await prisma.faq.create({ data: result.data });
  revalidateFaqs();
  redirect("/admin/faqs");
}

export async function updateFaq(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.faq.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return fail("That question no longer exists.");
  const result = readFaq(formData);
  if (!result.ok) return result.state;
  await prisma.faq.update({ where: { id }, data: result.data });
  revalidateFaqs();
  redirect("/admin/faqs");
}

export async function deleteFaq(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.faq.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return fail("That question no longer exists.");
  await prisma.faq.delete({ where: { id } });
  revalidateFaqs();
  redirect("/admin/faqs");
}

export async function toggleFaqActive(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.faq.findUnique({ where: { id }, select: { id: true, active: true } });
  if (!existing) return fail("That question no longer exists.");
  await prisma.faq.update({ where: { id }, data: { active: !existing.active } });
  revalidateFaqs();
  return {
    ok: true,
    message: existing.active ? "Hidden on the public FAQ page." : "Now visible on the public FAQ page.",
  };
}
