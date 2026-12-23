import "server-only";

import type { Prisma } from "@prisma/client";

export const puzzleCardInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
  solution: { select: { published: true } },
  reviews: { select: { rating: true } },
} satisfies Prisma.PuzzleInclude;

export function puzzleWhere(input: { q?: string; category?: string; solution?: string }): Prisma.PuzzleWhereInput {
  const words = (input.q ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 5);
  return {
    published: true,
    category: { active: true, ...(input.category ? { slug: input.category } : {}) },
    AND: [
      ...words.map((word) => ({
        OR: [
          { name: { contains: word, mode: "insensitive" as const } },
          { shortDescription: { contains: word, mode: "insensitive" as const } },
          { sku: { contains: word, mode: "insensitive" as const } },
          { category: { name: { contains: word, mode: "insensitive" as const } } },
        ],
      })),
      ...(input.solution === "no" ? [{ OR: [{ solution: { is: null } }, { solution: { is: { published: false } } }] }] : []),
    ],
    ...(input.solution === "yes" ? { solution: { is: { published: true } } } : {}),
  };
}
