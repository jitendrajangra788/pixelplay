"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requireAdmin, safeNextPath } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, signSession } from "@/lib/session-token";
import { generateTotpSecret, verifyTotp } from "@/lib/totp";
import { loginSchema } from "@/lib/validators";

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fail("Check the form and try again.", fieldErrors(parsed.error.issues));

  try {
    const email = parsed.data.email.toLowerCase();
    const admin = await prisma.admin.findUnique({ where: { email } });
    const valid = admin ? await bcrypt.compare(parsed.data.password, admin.passwordHash) : false;
    if (!admin || !valid) return fail("Those credentials don't match an admin account.");
    if (!admin.active) return fail("This admin account is deactivated.");
    if (admin.totpEnabled) {
      const code = String(formData.get("code") ?? "").trim();
      if (!code) {
        return fail("Enter the 6-digit code from your authenticator app.", { code: "Open your authenticator app for the code." });
      }
      if (!verifyTotp(admin.totpSecret, code)) {
        await logAudit({
          actor: { id: admin.id, email: admin.email },
          action: "auth.totp_failed",
          entityType: "Admin",
          entityId: admin.id,
        });
        return fail("That code didn't work. Codes change every 30 seconds — try the current one.", { code: "Wrong or expired code." });
      }
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signSession({ sub: admin.id, email: admin.email, name: admin.name });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    await logAudit({
      actor: { id: admin.id, email: admin.email },
      action: "auth.login",
      entityType: "Admin",
      entityId: admin.id,
    });
  } catch (error) {
    console.error("[admin.login]", error);
    return fail("Could not reach the database. Wait a moment and try again.");
  }

  redirect(safeNextPath(formData.get("next")));
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function startTotpSetup(): Promise<void> {
  const actor = await requireAdmin();
  const admin = await prisma.admin.findUnique({ where: { id: actor.id }, select: { totpEnabled: true } });
  if (!admin || admin.totpEnabled) return;
  await prisma.admin.update({ where: { id: actor.id }, data: { totpSecret: generateTotpSecret() } });
  revalidatePath("/admin/password");
}

export async function confirmTotpSetup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const admin = await prisma.admin.findUnique({ where: { id: actor.id }, select: { totpSecret: true, totpEnabled: true } });
  if (!admin?.totpSecret) return fail("Start the setup first.");
  if (admin.totpEnabled) return { ok: true, message: "2-step login is already on." };
  if (!verifyTotp(admin.totpSecret, String(formData.get("code") ?? ""))) {
    return fail("That code didn't match. Check the phone's clock and try the current code.", { code: "Wrong or expired code." });
  }
  await prisma.admin.update({ where: { id: actor.id }, data: { totpEnabled: true } });
  await logAudit({ actor, action: "auth.totp_enabled", entityType: "Admin", entityId: actor.id });
  revalidatePath("/admin/password");
  return { ok: true, message: "2-step login is on. You'll need the app code every time you sign in." };
}

export async function disableTotp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const admin = await prisma.admin.findUnique({ where: { id: actor.id }, select: { totpSecret: true, totpEnabled: true } });
  if (!admin?.totpEnabled) return { ok: true, message: "2-step login is already off." };
  if (!verifyTotp(admin.totpSecret, String(formData.get("code") ?? ""))) {
    return fail("Enter a current code from your app to turn this off.", { code: "Wrong or expired code." });
  }
  await prisma.admin.update({ where: { id: actor.id }, data: { totpEnabled: false, totpSecret: "" } });
  await logAudit({ actor, action: "auth.totp_disabled", entityType: "Admin", entityId: actor.id });
  revalidatePath("/admin/password");
  return { ok: true, message: "2-step login turned off." };
}

export async function changeAdminPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const errors: Record<string, string> = {};
  if (!currentPassword) errors.currentPassword = "Enter your current password.";
  if (newPassword.length < 8) errors.newPassword = "Use at least 8 characters.";
  else if (newPassword.length > 120) errors.newPassword = "Password is too long.";
  if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
  if (Object.keys(errors).length) return fail("Check the password fields.", errors);

  if (currentPassword === newPassword) {
    return fail("Choose a new password different from your current one.", {
      newPassword: "Must be different from your current password.",
    });
  }

  const admin = await prisma.admin.findUnique({ where: { id: actor.id }, select: { id: true, passwordHash: true } });
  if (!admin) return fail("Account not found.");

  const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!valid) return fail("Current password is incorrect.", { currentPassword: "Incorrect password." });

  await prisma.admin.update({
    where: { id: admin.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });

  await logAudit({
    actor,
    action: "auth.password_change",
    entityType: "Admin",
    entityId: admin.id,
  });

  return { ok: true, message: "Password updated. Use your new password the next time you sign in." };
}
