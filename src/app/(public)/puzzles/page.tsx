import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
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
      <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl md:text-5xl">Shop Puzzles</h1>
      <p className="mt-3 max-w-2xl text-sm text-neutral-500 sm:text-base">Wooden IQ puzzles to challenge, solve, and evolve.</p>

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
        <ul className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
          {cards.map((item) => {
            return (
              <li key={item.id}>
                <ProductCard item={item} />
              </li>
            );
          })}
          <li className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-6 text-center text-sm text-neutral-500">
            New puzzles coming soon
          </li>
        </ul>
      ) : (
        <p className="mt-10 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-10 text-sm text-neutral-500">
          No puzzles match these filters.
        </p>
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
      prisma.category.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    ]);
    const pages = pageCount(total, per);
    const page = Math.min(requestedPage, pages);
    const puzzles = await prisma.puzzle.findMany({
      where,
      include: puzzleCardInclude,
      orderBy: sort === "name" ? { name: "asc" } : { createdAt: "desc" },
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
        };
      }),
    };
  },
  ["puzzle-shop"],
  { revalidate: 60, tags: ["home"] },
);
