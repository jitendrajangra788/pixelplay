import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PuzzleForm } from "@/components/admin/puzzle-form";
import { updatePuzzle } from "@/lib/actions/puzzles";
import { flattenCategoryOptions } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { siteUrl } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit Puzzle" };

export default async function EditPuzzlePage({ params }: IdProps) {
  await requirePermission("catalog:write");
  const { id } = await params;
  const [puzzle, categories] = await Promise.all([
    prisma.puzzle.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
        solution: { include: { steps: { orderBy: { sortOrder: "asc" } } } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, parentId: true, sortOrder: true },
    }),
  ]);
  if (!puzzle) notFound();

  return (
    <PuzzleForm
      key={[...puzzle.images.map((image) => image.id), puzzle.productVideoUrl, puzzle.solution?.pdfUrl ?? "", puzzle.slug].join("|")}
      action={updatePuzzle}
      categories={flattenCategoryOptions(categories)}
      puzzle={puzzle}
      siteOrigin={siteUrl()}
    />
  );
}
