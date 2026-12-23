import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit collection" };

export default async function EditCollectionPage({ params }: IdProps) {
  await requirePermission("catalog:write");
  const { id } = await params;
  const [collection, puzzles] = await Promise.all([
    prisma.collection.findUnique({
      where: { id },
      include: { puzzles: { select: { puzzleId: true } } },
    }),
    prisma.puzzle.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!collection) notFound();

  return (
    <>
      <AdminHeader
        title="Edit collection"
        description={collection.name}
      />
      <CollectionForm collection={collection} puzzles={puzzles} />
    </>
  );
}
