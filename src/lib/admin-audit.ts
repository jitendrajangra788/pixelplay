import "server-only";

import { prisma } from "@/lib/db";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";

export async function listAuditLogs(input: {
  q?: string;
  action?: string;
  entityType?: string;
  page?: number;
}) {
  const page = Math.max(1, input.page ?? 1);
  const take = ADMIN_PAGE_SIZE;
  const skip = (page - 1) * take;
  const q = input.q?.trim() ?? "";
  const action = input.action?.trim() ?? "";
  const entityType = input.entityType?.trim() ?? "";

  const where = {
    AND: [
      q
        ? {
            OR: [
              { actorEmail: { contains: q, mode: "insensitive" as const } },
              { action: { contains: q, mode: "insensitive" as const } },
              { entityType: { contains: q, mode: "insensitive" as const } },
              { entityId: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {},
      action ? { action: { contains: action, mode: "insensitive" as const } } : {},
      entityType ? { entityType: { equals: entityType, mode: "insensitive" as const } } : {},
    ],
  };

  const [total, rows, entityTypes] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.auditLog.findMany({
      distinct: ["entityType"],
      select: { entityType: true },
      orderBy: { entityType: "asc" },
      take: 40,
    }),
  ]);

  return {
    total,
    page,
    pages: Math.max(1, Math.ceil(total / take)),
    rows,
    entityTypes: entityTypes.map((row) => row.entityType).filter(Boolean),
  };
}
