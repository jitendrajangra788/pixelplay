import type { Metadata } from "next";
import Link from "next/link";
import { CategoryTree } from "@/components/admin/category-tree";
import { QuickCategoryForm } from "@/components/admin/quick-category-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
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
  const nestedCount = categories.filter((row) => row.parentId).length;
  const featuredCount = categories.filter((row) => row.featured).length;

  return (
    <>
      <AdminHeader
        title="Categories"
        description="Nest shelves, reorder, and keep products safe before deleting. Changes sync to the public shop."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link
              href="/admin/collections"
              className="inline-flex items-center justify-center rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900"
            >
              Collections
            </Link>
            <Link
              href="/admin/categories/new"
              className="inline-flex items-center justify-center rounded-full bg-[#1c1f26] px-4 py-2.5 text-sm font-semibold text-[#e4c65a]"
            >
              Add category
            </Link>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <Stat label="Total" value={String(categories.length)} />
        <Stat label="Active" value={String(activeCount)} />
        <Stat label="Nested" value={String(nestedCount)} />
        <Stat label="Featured" value={String(featuredCount)} />
      </div>

      <div className="mb-4 sm:mb-6">
        <QuickCategoryForm />
      </div>

      <form method="get" className="mb-4 flex flex-col gap-2 sm:max-w-xl sm:flex-row">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name, slug, description…"
          className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none placeholder:text-neutral-400 focus:border-neutral-950"
        />
        <button className="inline-flex items-center justify-center rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 sm:shrink-0">
          Search
        </button>
      </form>

      {q ? (
        <p className="mb-3 text-xs text-neutral-500">
          Showing results for “{q}” ·{" "}
          <Link href="/admin/categories" className="font-medium text-[#9a7b1f] hover:underline">
            Clear
          </Link>
        </p>
      ) : null}

      <CategoryTree categories={categories} />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white px-3 py-3 sm:px-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
      <p className="mt-1 text-xl font-semibold text-neutral-950 sm:text-2xl">{value}</p>
    </div>
  );
}
