"use server";

import { redirect } from "next/navigation";
import { getAccount } from "@/lib/account";
import { prisma } from "@/lib/db";

export async function placeOrder(formData: FormData) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/cart");

  const lines = String(formData.get("lines") ?? "")
    .split(",")
    .slice(0, 40)
    .flatMap((part) => {
      const [id, qtyRaw] = part.split(":");
      const quantity = Number(qtyRaw);
      if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return [];
      return [{ id, quantity }];
    });

  const puzzles = lines.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: lines.map((line) => line.id) }, published: true, category: { active: true }, priceCents: { gt: 0 } },
        select: { id: true, name: true, priceCents: true },
      })
    : [];
  const priced = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  const items = lines.flatMap((line) => {
    const puzzle = priced.get(line.id);
    return puzzle ? [{ puzzleId: puzzle.id, title: puzzle.name, priceCents: puzzle.priceCents, quantity: line.quantity }] : [];
  });
  if (!items.length) redirect("/cart");

  const totalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  await prisma.shopOrder.create({
    data: {
      userId: account.id,
      email: account.email,
      totalCents,
      items: { create: items },
    },
  });
  redirect("/account?placed=1");
}
