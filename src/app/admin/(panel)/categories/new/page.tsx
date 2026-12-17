import type { Metadata } from "next";
import Link from "next/link";
import { CategoryForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { flattenCategoryOptions } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import { ghostButtonClass } from "@/lib/styles";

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
        action={
          <Link href="/admin/categories" className={ghostButtonClass}>
            ← Categories
          </Link>
        }
      />
      <CategoryForm parents={parents} />
    </>
  );
}
