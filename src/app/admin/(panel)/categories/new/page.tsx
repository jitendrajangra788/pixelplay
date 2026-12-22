import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { flattenCategoryOptions } from "@/lib/category-tree";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "New category" };

export default async function NewCategoryPage() {
  const rows = await prisma.category.findMany({
    select: { id: true, name: true, parentId: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const parents = flattenCategoryOptions(rows);

  return (
    <>
      <AdminHeader
        title="New category"
        description="Create a shop shelf. Leave parent empty for a top-level category — inactive stays hidden on the storefront."
      />
      <CategoryForm parents={parents} />
    </>
  );
}
