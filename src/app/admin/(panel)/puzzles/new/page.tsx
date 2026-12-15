import type { Metadata } from "next";
import { PuzzleForm } from "@/components/admin/puzzle-form";
import { createPuzzle } from "@/lib/actions/puzzles";
import { flattenCategoryOptions } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export const metadata: Metadata = { title: "Create New Puzzle" };

export default async function NewPuzzlePage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true, sortOrder: true },
  });

  return (
    <PuzzleForm
      action={createPuzzle}
      categories={flattenCategoryOptions(categories)}
      siteOrigin={siteUrl()}
    />
  );
}
