"use server";

import { revalidatePath } from "next/cache";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { AUDIENCE_LABELS, formatTags, getCampaignRecipients, parseCampaignAudience } from "@/lib/admin-customers";
import { prisma } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { customerDisabledSchema, customerNoteSchema, customerTagsSchema } from "@/lib/validators";
import { checked, siteUrl } from "@/lib/utils";

export async function sendSegmentCampaign(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("customers:manage");
  const audience = parseCampaignAudience(String(formData.get("audience") ?? ""));
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 150);
  const message = String(formData.get("message") ?? "").trim().slice(0, 5000);
  const testOnly = formData.get("mode") === "test";

  const errors: Record<string, string> = {};
  if (subject.length < 3) errors.subject = "Write a subject line.";
  if (message.length < 10) errors.message = "Write a longer message.";
  if (Object.keys(errors).length) return fail("Check the campaign fields.", errors);
  if (!mailConfigured()) return fail("Email is not set up yet. Add SMTP_HOST, SMTP_USER and SMTP_PASS to the server .env.");

  const footer = `\n\n—\nA3 IQ Puzzle · ${siteUrl()}\nYou're getting this because you shopped with or subscribed to A3 IQ Puzzle. Reply "unsubscribe" to stop these emails.`;
  const personalize = (name: string) => message.replaceAll("{name}", name.split(" ")[0] || "there") + footer;

  if (testOnly) {
    const ok = await sendMail({ to: actor.email, subject: `[Test] ${subject}`, text: personalize("Test") });
    return ok ? { ok: true, message: `Test email sent to ${actor.email}.` } : fail("Test email failed — check the SMTP settings.");
  }

  const recipients = await getCampaignRecipients(audience);
  if (!recipients.length) return fail("Nobody is in that segment yet.");

  let sent = 0;
  for (const recipient of recipients) {
    if (await sendMail({ to: recipient.email, subject, text: personalize(recipient.name) })) sent += 1;
  }

  await logAudit({
    actor,
    action: "customers.campaign",
    entityType: "Campaign",
    meta: { audience, subject, recipients: recipients.length, sent },
  });
  return { ok: sent > 0, message: `Sent to ${sent} of ${recipients.length} ${AUDIENCE_LABELS[audience].toLowerCase()}.` };
}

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
