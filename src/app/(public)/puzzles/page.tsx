import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { EmptyNote } from "@/components/site/chrome";
import { Pagination } from "@/components/site/pagination";
import { ProductCard } from "@/components/site/product-card";
import { prisma } from "@/lib/db";
import { puzzleCardInclude, puzzleWhere } from "@/lib/puzzle-query";
import type { SearchProps } from "@/lib/page-types";
import { storeChipActiveClass, storeChipClass } from "@/lib/styles";
import { cn, firstParam, pageCount, parsePage, ratingOf, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop Puzzles",
  description: "Wooden IQ puzzles to challenge, solve, and evolve.",
};

export default async function PuzzlesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const difficulty = firstParam(params.difficulty);
  const solution = firstParam(params.solution);
  const sort = firstParam(params.sort) === "name" ? "name" : "newest";
  const per = firstParam(params.per) === "48" ? 48 : 24;
  const { pages, page, categories, cards } = await loadShop(q, category, difficulty, solution, sort, per, parsePage(params.page));
  const query = {
    q,
    category,
    difficulty,
    solution,
    sort: sort === "name" ? "name" : undefined,
    per: per === 48 ? "48" : undefined,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a7b1f]">Catalog</p>
      <h1 className="mt-2 text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl md:text-5xl">Shop Puzzles</h1>
      <p className="mt-3 max-w-2xl text-sm text-neutral-500 sm:text-base">
        Published puzzles from active admin categories — prices and stock stay in sync with inventory.
      </p>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-8 sm:flex-wrap sm:overflow-visible sm:px-0">
        <Link href={withQuery("/puzzles", { ...query, category: undefined }, 1)} className={cn("shrink-0", !category ? storeChipActiveClass : storeChipClass)}>
          All
        </Link>
        {categories.map((item) => (
          <Link
            key={item.slug}
            href={withQuery("/puzzles", { ...query, category: item.slug }, 1)}
            className={cn("shrink-0", category === item.slug ? storeChipActiveClass : storeChipClass)}
          >
            {item.name}
          </Link>
        ))}
      </div>

      {cards.length ? (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {cards.map((item) => (
            <li key={item.id}>
              <ProductCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10">
          <EmptyNote href="/categories" action="Browse categories">
            No puzzles match these filters. Try another category or clear search.
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/puzzles", query, next)} />
    </div>
  );
}

const loadShop = unstable_cache(
  async (q: string, category: string, difficulty: string, solution: string, sort: string, per: number, requestedPage: number) => {
    const where = puzzleWhere({ q, category, difficulty, solution });
    const [total, categories] = await Promise.all([
      prisma.puzzle.count({ where }),
      prisma.category.findMany({
        where: { active: true, OR: [{ parentId: null }, { puzzles: { some: { published: true } } }] },
        orderBy: [{ featured: "desc" }, { name: "asc" }],
        select: { name: true, slug: true },
      }),
    ]);
    const pages = pageCount(total, per);
    const page = Math.min(requestedPage, pages);
    const puzzles = await prisma.puzzle.findMany({
      where,
      include: puzzleCardInclude,
      orderBy: sort === "name" ? { name: "asc" } : [{ featured: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * per,
      take: per,
    });
    return {
      pages,
      page,
      categories,
      cards: puzzles.map((puzzle) => {
        const rating = ratingOf(puzzle.reviews);
        return {
          id: puzzle.id,
          kind: "puzzle" as const,
          title: puzzle.name,
          href: `/puzzles/${puzzle.slug}`,
          image: puzzle.images[0]?.imageUrl ?? "",
          category: puzzle.category.name,
          categorySlug: puzzle.category.slug,
          blurb: puzzle.description,
          featured: puzzle.featured,
          priceCents: puzzle.priceCents,
          rating: rating.rating,
          reviewCount: rating.reviewCount,
          trackInventory: puzzle.trackInventory,
          stockQty: puzzle.stockQty,
          allowBackorder: puzzle.allowBackorder,
          lowStockAt: puzzle.lowStockAt,
        };
      }),
    };
  },
  ["puzzle-shop"],
  { revalidate: 60, tags: ["home"] },
);
