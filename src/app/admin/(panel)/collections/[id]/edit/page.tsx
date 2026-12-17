import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Edit collection" };

export default async function EditCollectionPage({ params }: IdProps) {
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
        action={
          <Link href="/admin/collections" className={ghostButtonClass}>
            ← Collections
          </Link>
        }
      />
      <CollectionForm collection={collection} puzzles={puzzles} />
    </>
  );
}
