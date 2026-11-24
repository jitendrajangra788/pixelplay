import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const puzzleCardInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
  solution: { select: { published: true } },
  reviews: { select: { rating: true } },
} satisfies Prisma.PuzzleInclude;

export function puzzleWhere(input: { q?: string; category?: string; difficulty?: string; solution?: string }): Prisma.PuzzleWhereInput {
  const difficulty = Number(input.difficulty);
  return {
    published: true,
    category: { active: true, ...(input.category ? { slug: input.category } : {}) },
    ...(input.q ? { name: { contains: input.q, mode: "insensitive" } } : {}),
    ...(input.difficulty && Number.isInteger(difficulty) ? { difficulty } : {}),
    ...(input.solution === "yes" ? { solution: { is: { published: true } } } : {}),
    ...(input.solution === "no" ? { OR: [{ solution: { is: null } }, { solution: { is: { published: false } } }] } : {}),
  };
}
