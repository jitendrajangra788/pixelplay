import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { EmptyNote, PageHeader, PageShell, StoreTrustStrip } from "@/components/site/chrome";
import { prisma } from "@/lib/db";
import { storeChipClass, storeChipActiveClass, storeFieldClass } from "@/lib/styles";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, tally } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse wooden IQ puzzles by collection.",
};

export default async function CategoriesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const categories = await loadCategories(q);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Shop"
        title="Categories"
        text="Explore collections of mechanical, logical, and educational wooden IQ puzzles."
      />
      <StoreTrustStrip className="mt-6 sm:mt-7" />

      <form
        className="mt-6 flex max-w-xl flex-col gap-2 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-3 sm:mt-7 sm:flex-row sm:items-center sm:p-3.5"
        method="get"
      >
        <input name="q" defaultValue={q} placeholder="Search categories" className={storeFieldClass} aria-label="Search categories" />
        <button type="submit" className={`${q ? storeChipActiveClass : storeChipClass} sm:shrink-0`}>
          Search
        </button>
      </form>

      {categories.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              prefetch
              className="group min-w-0 overflow-hidden rounded-[1.25rem] border border-[#d4af37]/20 bg-[#12100c] transition hover:-translate-y-0.5 hover:border-[#c9a227]/50 hover:shadow-[0_22px_44px_-28px_rgba(201,162,39,0.25)] sm:rounded-[1.35rem]"
            >
              <span className="relative block aspect-[16/10] overflow-hidden bg-[#1a1612]">
                <Cover
                  src={category.coverImage || "/media/puzzle/img_1995.webp"}
                  alt=""
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="transition duration-500 group-hover:scale-105"
                />
                {category.featured ? (
                  <span className="absolute left-3 top-3 rounded-full bg-[#1c1f26]/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e4c65a] backdrop-blur-sm">
                    Featured
                  </span>
                ) : null}
              </span>
              <span className="block p-4 sm:p-5">
                <span className="block font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-[#f3eee4] transition group-hover:text-[#e8d48a]">
                  {category.name}
                </span>
                <span className="mt-2 line-clamp-2 block text-sm leading-6 text-[#9a9080]">{category.description}</span>
                <span className="mt-3 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#7d766a]">
                  {tally(category._count.puzzles, "puzzle", "puzzles")}
                  {category._count.children ? ` · ${tally(category._count.children, "subcategory", "subcategories")}` : ""}
                </span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyNote href="/puzzles" action="Browse all puzzles">
            {q ? "No categories match that search." : "No categories yet. Check back soon."}
          </EmptyNote>
        </div>
      )}
    </PageShell>
  );
}

const loadCategories = unstable_cache(
  async (q: string) => {
    const categories = await prisma.category.findMany({
      where: {
        active: true,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : { parentId: null }),
      },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            puzzles: { where: { published: true } },
            photos: true,
            videos: { where: { published: true } },
            children: { where: { active: true } },
          },
        },
      },
    });
    return categories.map((category) => ({
      id: category.id,
      slug: category.slug,
      name: category.name,
      description: category.description,
      coverImage: category.coverImage,
      featured: category.featured,
      _count: category._count,
    }));
  },
  ["category-shelves"],
  { revalidate: 60, tags: ["home"] },
);
