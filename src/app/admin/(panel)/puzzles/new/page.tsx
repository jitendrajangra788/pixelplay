import type { Metadata } from "next";
import { PuzzleForm } from "@/components/admin/puzzle-form";
import { AdminHeader } from "@/components/admin/shell";
import { createPuzzle } from "@/lib/actions/puzzles";
import { flattenCategoryOptions } from "@/lib/category-tree";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Add product" };

export default async function NewPuzzlePage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true, sortOrder: true },
  });
  return (
    <>
      <AdminHeader title="Add product" description="Images are stored as WebP. Inventory tracking is optional until you enable it." />
      <PuzzleForm action={createPuzzle} categories={flattenCategoryOptions(categories)} />
    </>
  );
}
