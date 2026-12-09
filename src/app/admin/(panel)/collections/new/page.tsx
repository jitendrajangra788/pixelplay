import type { Metadata } from "next";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage() {
  const puzzles = await prisma.puzzle.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <>
      <AdminHeader title="New collection" description="Group puzzles for Best Sellers, New Arrivals, gifts, and campaigns." />
      <CollectionForm puzzles={puzzles} />
    </>
  );
}
