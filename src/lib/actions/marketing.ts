"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionState } from "@/lib/action-state";
import { getAccount } from "@/lib/account";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readEmail(formData: FormData) {
  return String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 160);
}

export async function subscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = readEmail(formData);
  if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.", { email: "Enter a valid email address." });

  const source = String(formData.get("source") ?? "footer").slice(0, 40) || "footer";
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: { active: true },
    create: { email, active: true, source },
  });
  return { ok: true, message: "You're subscribed — puzzle drops and offers will land in your inbox." };
}

export async function unsubscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = readEmail(formData);
  if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.", { email: "Enter a valid email address." });
  await prisma.newsletterSubscriber.updateMany({ where: { email }, data: { active: false } });
  return { ok: true, message: "You've been unsubscribed. You can re-subscribe anytime." };
}

export async function requestRestock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const puzzleId = String(formData.get("puzzleId") ?? "");
  let email = readEmail(formData);
  if (!email) {
    const account = await getAccount();
    email = account?.email.toLowerCase() ?? "";
  }
  if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.", { email: "Enter a valid email address." });
  if (!puzzleId) return fail("Missing puzzle.");

  const puzzle = await prisma.puzzle.findUnique({
    where: { id: puzzleId },
    select: { id: true, published: true },
  });
  if (!puzzle?.published) return fail("That puzzle is not available.");

  await prisma.restockRequest.upsert({
    where: { puzzleId_email: { puzzleId: puzzle.id, email } },
    update: { notifiedAt: null },
    create: { puzzleId: puzzle.id, email },
  });
  return { ok: true, message: "Done — we'll email you the moment this puzzle is back in stock." };
}

export async function setSubscriberActive(formData: FormData): Promise<void> {
  await requirePermission("customers:manage");
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "1";
  if (!id) return;
  await prisma.newsletterSubscriber.updateMany({ where: { id }, data: { active } });
  revalidatePath("/admin/newsletter");
}

export async function deleteSubscriber(formData: FormData): Promise<void> {
  await requirePermission("customers:manage");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.newsletterSubscriber.deleteMany({ where: { id } });
  revalidatePath("/admin/newsletter");
}
