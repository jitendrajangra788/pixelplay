import type { Metadata } from "next";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage() {
  await requirePermission("catalog:write");
  const puzzles = await prisma.puzzle.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <>
      <AdminHeader
        title="New collection"
        description="Group puzzles into a shop shelf or campaign set. Featured collections surface on the homepage."
      />
      <CollectionForm puzzles={puzzles} />
    </>
  );
}
