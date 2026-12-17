import type { Metadata } from "next";
import Link from "next/link";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage() {
  const puzzles = await prisma.puzzle.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <>
      <AdminHeader
        title="New collection"
        description="Group puzzles into a shop shelf or campaign set. Featured collections surface on the homepage."
        action={
          <Link href="/admin/collections" className={ghostButtonClass}>
            ← Collections
          </Link>
        }
      />
      <CollectionForm puzzles={puzzles} />
    </>
  );
}
