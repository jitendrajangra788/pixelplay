"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission, type AdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeRole, parsePermissions, rolePermissions, samePermissions, type AdminRole } from "@/lib/permissions";
import { checked } from "@/lib/utils";
import { staffCreateSchema, staffUpdateSchema } from "@/lib/validators";

function revalidateStaff(id?: string) {
  revalidatePath("/admin/staff");
  if (id) revalidatePath(`/admin/staff/${id}`);
  revalidatePath("/admin/audit");
}

/** Owners always have everything; a list equal to the role preset is stored as "follow the role". */
function accessFromForm(role: AdminRole, formData: FormData) {
  if (role === "owner") return { customAccess: false, permissions: [] as string[] };
  const picked = parsePermissions(formData.getAll("permissions"));
  if (samePermissions(picked, rolePermissions(role))) return { customAccess: false, permissions: [] as string[] };
  return { customAccess: true, permissions: picked as string[] };
}

function effectiveAccess(role: AdminRole, access: { customAccess: boolean; permissions: string[] }) {
  if (role === "owner") return "all";
  return access.customAccess ? access.permissions : rolePermissions(role);
}

async function ownerCount(excludeId?: string) {
  return prisma.admin.count({
    where: {
      role: "owner",
      active: true,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

async function guardLastOwner(actor: AdminActor, target: { id: string; role: string; active: boolean }, next: { role: string; active: boolean }) {
  const wasOwner = normalizeRole(target.role) === "owner" && target.active;
  const staysOwner = next.role === "owner" && next.active;
  if (wasOwner && !staysOwner) {
    const remaining = await ownerCount(target.id);
    if (remaining < 1) return fail("Keep at least one active owner account.");
  }
  if (target.id === actor.id && !next.active) {
    return fail("You cannot deactivate your own account.");
  }
  if (target.id === actor.id && next.role !== "owner") {
    return fail("You cannot demote your own owner role.");
  }
  return null;
}

export async function createStaff(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("staff:manage");
  const parsed = staffCreateSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
    active: checked(formData, "active"),
  });
  if (!parsed.success) return fail("Check the staff fields.", fieldErrors(parsed.error.issues));

  const email = parsed.data.email.toLowerCase();
  const clash = await prisma.admin.findUnique({ where: { email }, select: { id: true } });
  if (clash) return fail("That email is already used.", { email: "Choose another email." });

  const access = accessFromForm(parsed.data.role, formData);
  const created = await prisma.admin.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: parsed.data.role,
      active: parsed.data.active,
      ...access,
    },
  });

  await logAudit({
    actor,
    action: "staff.create",
    entityType: "Admin",
    entityId: created.id,
    meta: { email: created.email, role: created.role, active: created.active, access: effectiveAccess(parsed.data.role, access) },
  });

  revalidateStaff(created.id);
  redirect("/admin/staff");
}

export async function updateStaff(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("staff:manage");
  const parsed = staffUpdateSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password") ?? "",
    role: formData.get("role"),
    active: checked(formData, "active"),
  });
  if (!parsed.success) return fail("Check the staff fields.", fieldErrors(parsed.error.issues));

  const existing = await prisma.admin.findUnique({ where: { id: parsed.data.id } });
  if (!existing) return fail("That staff account no longer exists.");

  const blocked = await guardLastOwner(actor, existing, { role: parsed.data.role, active: parsed.data.active });
  if (blocked) return blocked;

  const access = accessFromForm(parsed.data.role, formData);
  const nextAccess = effectiveAccess(parsed.data.role, access);
  if (existing.id === actor.id && nextAccess !== "all" && !nextAccess.includes("staff:manage")) {
    return fail("You cannot remove your own Staff & roles access.");
  }

  const email = parsed.data.email.toLowerCase();
  const clash = await prisma.admin.findFirst({
    where: { email, id: { not: existing.id } },
    select: { id: true },
  });
  if (clash) return fail("That email is already used.", { email: "Choose another email." });

  const password = (parsed.data.password ?? "").trim();
  if (password && password.length < 8) {
    return fail("Password must be at least 8 characters.", { password: "Password must be at least 8 characters." });
  }

  const updated = await prisma.admin.update({
    where: { id: existing.id },
    data: {
      name: parsed.data.name,
      email,
      role: parsed.data.role,
      active: parsed.data.active,
      ...access,
      ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}),
    },
  });

  await logAudit({
    actor,
    action: "staff.update",
    entityType: "Admin",
    entityId: updated.id,
    meta: {
      email: updated.email,
      role: updated.role,
      active: updated.active,
      access: nextAccess,
      passwordChanged: Boolean(password),
    },
  });

  revalidateStaff(updated.id);
  redirect("/admin/staff");
}

export async function setStaffActive(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("staff:manage");
  const id = String(formData.get("id") ?? "");
  const active = checked(formData, "active");
  const existing = await prisma.admin.findUnique({ where: { id } });
  if (!existing) return fail("That staff account no longer exists.");

  const blocked = await guardLastOwner(actor, existing, { role: existing.role, active });
  if (blocked) return blocked;

  await prisma.admin.update({ where: { id }, data: { active } });
  await logAudit({
    actor,
    action: active ? "staff.activate" : "staff.deactivate",
    entityType: "Admin",
    entityId: id,
    meta: { email: existing.email },
  });
  revalidateStaff(id);
  return { ok: true, message: active ? "Staff activated." : "Staff deactivated." };
}
