import "server-only";

import { createAdminNotification } from "@/lib/admin-notifications";
import { prisma } from "@/lib/db";
import { sendRestockEmail } from "@/lib/mail";

/**
 * Emails everyone waiting on a puzzle that just came back in stock.
 * Safe to call after any stock increase — pending requests only.
 */
export async function notifyRestock(puzzleId: string): Promise<number> {
  const [puzzle, pending] = await Promise.all([
    prisma.puzzle.findUnique({
      where: { id: puzzleId },
      select: { name: true, slug: true, published: true },
    }),
    prisma.restockRequest.findMany({
      where: { puzzleId, notifiedAt: null },
      select: { id: true, email: true },
    }),
  ]);
  if (!puzzle || !pending.length) return 0;

  const now = new Date();
  await Promise.all(
    pending.map(async (request) => {
      if (puzzle.published) {
        await sendRestockEmail(request.email, puzzle.name, puzzle.slug).catch(() => undefined);
      }
      await prisma.restockRequest.update({ where: { id: request.id }, data: { notifiedAt: now } }).catch(() => undefined);
    }),
  );

  await createAdminNotification({
    type: "restock.notified",
    title: `Restock alerts sent: ${puzzle.name}`,
    body: `${pending.length} customer${pending.length === 1 ? "" : "s"} emailed that this puzzle is back in stock.`,
    href: "/admin/inventory",
    entityId: puzzleId,
  }).catch(() => undefined);

  return pending.length;
}
