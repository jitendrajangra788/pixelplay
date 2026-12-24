import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, normalizeRole, parsePermissions, type AdminRole, type Permission } from "@/lib/permissions";
import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "@/lib/session-token";

export { SESSION_COOKIE };

export type AdminActor = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  /** Custom access list, or null when the role preset applies. */
  permissions: Permission[] | null;
};

export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getAdminActor(): Promise<AdminActor | null> {
  const session = await getSession();
  if (!session) return null;
  const admin = await prisma.admin.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, role: true, active: true, customAccess: true, permissions: true },
  });
  if (!admin || !admin.active) return null;
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: normalizeRole(admin.role),
    permissions: admin.customAccess ? parsePermissions(admin.permissions) : null,
  };
}

export async function requireAdmin(): Promise<AdminActor> {
  const actor = await getAdminActor();
  if (!actor) redirect("/admin/login");
  return actor;
}

export async function requirePermission(permission: Permission): Promise<AdminActor> {
  const actor = await requireAdmin();
  if (!can(actor, permission)) redirect("/admin?denied=1");
  return actor;
}

export function safeNextPath(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "/admin";
  if (!value.startsWith("/admin")) return "/admin";
  if (value.startsWith("//") || value.startsWith("/admin/login")) return "/admin";
  return value;
}
