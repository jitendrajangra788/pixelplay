import type { Metadata } from "next";
import Link from "next/link";
import { CategoryTree } from "@/components/admin/category-tree";
import {
  AdminFilterChips,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { QuickCategoryForm } from "@/components/admin/quick-category-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, ghostButtonClass } from "@/lib/styles";
import { firstParam } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Categories" };

type FilterId = "all" | "active" | "inactive" | "nested" | "featured";

function parseFilter(raw: string): FilterId {
  const allowed: FilterId[] = ["all", "active", "inactive", "nested", "featured"];
  return (allowed.includes(raw as FilterId) ? raw : "all") as FilterId;
}

export default async function AdminCategoriesPage({ searchParams }: SearchProps) {
  await requirePermission("catalog:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const categories = await prisma.category.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { puzzles: true, videos: true, photos: true, blogs: true, children: true } } },
  });

  const activeCount = categories.filter((row) => row.active).length;
  const inactiveCount = categories.filter((row) => !row.active).length;
  const nestedCount = categories.filter((row) => row.parentId).length;
  const featuredCount = categories.filter((row) => row.featured).length;

  const visible = categories.filter((row) => {
    if (filter === "active") return row.active;
    if (filter === "inactive") return !row.active;
    if (filter === "nested") return Boolean(row.parentId);
    if (filter === "featured") return row.featured;
    return true;
  });

  return (
    <>
      <AdminHeader
        title="Categories"
        description="Nest shelves, reorder, and keep products safe before deleting. Changes sync to the public shop."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link href="/admin/collections" className={ghostButtonClass}>
              Collections
            </Link>
            <Link href="/admin/categories/new" className={buttonClass}>
              Add category
            </Link>
          </div>
        }
      />

      <AdminStatGrid>
        <AdminStat label="Total" value={categories.length} />
        <AdminStat label="Active" value={activeCount} tone="ok" />
        <AdminStat label="Nested" value={nestedCount} />
        <AdminStat label="Featured" value={featuredCount} tone="accent" />
      </AdminStatGrid>

      <div className="mb-4 sm:mb-6">
        <QuickCategoryForm />
      </div>

      <AdminSearchBar
        action="/admin/categories"
        q={q}
        placeholder="Search name, slug, description…"
        hidden={{ status: filter === "all" ? "" : filter }}
      />

      <AdminFilterChips
        pathname="/admin/categories"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All", count: categories.length },
          { id: "active", label: "Active", count: activeCount },
          { id: "inactive", label: "Inactive", count: inactiveCount },
          { id: "nested", label: "Nested", count: nestedCount },
          { id: "featured", label: "Featured", count: featuredCount },
        ]}
      />

      <AdminResultMeta shown={visible.length} total={categories.length} q={q} filter={filter} clearHref="/admin/categories" />

      <CategoryTree categories={visible} />
    </>
  );
}
