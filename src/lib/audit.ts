import "server-only";

import { prisma } from "@/lib/db";
import type { AdminActor } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function logAudit(input: {
  actor?: Pick<AdminActor, "id" | "email"> | null;
  action: string;
  entityType: string;
  entityId?: string;
  meta?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actor?.id ?? null,
        actorEmail: input.actor?.email ?? "",
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? "",
        meta: input.meta ?? undefined,
      },
    });
  } catch (error) {
    console.error("[audit]", error);
  }
}
