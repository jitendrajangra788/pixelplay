import "server-only";

import { prisma } from "@/lib/db";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { normalizeRole, parsePermissions, permissionsFor, roleLabel } from "@/lib/permissions";

export async function listStaff(page = 1) {
  const take = ADMIN_PAGE_SIZE;
  const skip = (Math.max(1, page) - 1) * take;
  const [total, rows] = await Promise.all([
    prisma.admin.count(),
    prisma.admin.findMany({
      orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
      skip,
      take,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  return {
    total,
    page,
    pages: Math.max(1, Math.ceil(total / take)),
    rows: rows.map((row) => ({
      ...row,
      role: normalizeRole(row.role),
      roleLabel: roleLabel(normalizeRole(row.role)),
    })),
  };
}

export async function getStaff(id: string) {
  const row = await prisma.admin.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      customAccess: true,
      permissions: true,
      active: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!row) return null;
  const role = normalizeRole(row.role);
  return { ...row, role, permissions: permissionsFor({ role, permissions: row.customAccess ? parsePermissions(row.permissions) : null }) };
}
