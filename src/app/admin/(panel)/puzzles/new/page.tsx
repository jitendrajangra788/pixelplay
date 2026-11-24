import type { Metadata } from "next";
import { PuzzleForm } from "@/components/admin/puzzle-form";
import { AdminHeader } from "@/components/admin/shell";
import { createPuzzle } from "@/lib/actions/puzzles";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Add puzzle" };

export default async function NewPuzzlePage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminHeader title="Add puzzle" description="Images are stored as WebP. A solution stays private until you publish it." />
      <PuzzleForm action={createPuzzle} categories={categories} />
    </>
  );
}
