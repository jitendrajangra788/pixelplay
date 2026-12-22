import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { EmptyNote, PageHeader, PageShell, StoreTrustStrip } from "@/components/site/chrome";
import { Pagination } from "@/components/site/pagination";
import { ProductCard } from "@/components/site/product-card";
import { prisma } from "@/lib/db";
import { puzzleCardInclude, puzzleWhere } from "@/lib/puzzle-query";
import type { SearchProps } from "@/lib/page-types";
import { getSettings } from "@/lib/queries";
import { storeChipActiveClass, storeChipClass, storeFieldClass } from "@/lib/styles";
import { cn, firstParam, formatMoney, pageCount, parsePage, ratingOf, withQuery } from "@/lib/utils";

export async function generateMetadata({ searchParams }: SearchProps): Promise<Metadata> {
  const params = await searchParams;
  const slug = firstParam(params.category);
  const category = slug
    ? await prisma.category.findFirst({ where: { slug, active: true }, select: { name: true, slug: true, description: true } })
    : null;
  const searching = Boolean(firstParam(params.q));
  if (category) {
    return {
      title: `${category.name} — Wooden IQ Puzzles`,
      description: category.description || `Shop ${category.name} wooden IQ puzzles and brain teasers online in India.`,
      alternates: { canonical: `/puzzles?category=${encodeURIComponent(category.slug)}` },
      robots: searching ? { index: false, follow: true } : undefined,
    };
  }
  return {
    title: "Shop Wooden IQ Puzzles Online",
    description: "Browse premium wooden IQ puzzles and brain teasers — mechanical, logical, and educational. Fast delivery across India.",
    alternates: { canonical: "/puzzles" },
    robots: searching ? { index: false, follow: true } : undefined,
  };
}

export default async function PuzzlesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const solution = firstParam(params.solution);
  const sort = firstParam(params.sort) === "name" ? "name" : "newest";
  const per = firstParam(params.per) === "48" ? 48 : 24;
  const [{ pages, page, categories, cards, total }, settings] = await Promise.all([
    loadShop(q, category, solution, sort, per, parsePage(params.page)),
    getSettings(),
  ]);
  const query = {
    q,
    category,
    solution,
    sort: sort === "name" ? "name" : undefined,
    per: per === 48 ? "48" : undefined,
  };
  const freeShip =
    settings.flatShippingCents > 0
      ? `Free shipping on orders over ${formatMoney(settings.freeShippingCents)}.`
      : "Free shipping on every order.";

  return (
    <PageShell>
      <PageHeader
        eyebrow="Catalog"
        title="Shop puzzles"
        text={`Premium wooden IQ puzzles from A3 IQ Puzzle. ${freeShip} Online payment only — exchange only, no returns.`}
      />

      <StoreTrustStrip className="mt-6 sm:mt-7" />

      <form
        method="get"
        className="sticky top-16 z-10 mt-6 grid gap-2 rounded-2xl border border-[#d4af37]/20 bg-[#12100c]/95 p-3 shadow-[0_12px_40px_-28px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:top-[4.75rem] sm:mt-7 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-2.5 sm:p-3.5"
      >
        {category ? <input type="hidden" name="category" value={category} /> : null}
        {solution ? <input type="hidden" name="solution" value={solution} /> : null}
        {per === 48 ? <input type="hidden" name="per" value="48" /> : null}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search puzzles…"
          aria-label="Search puzzles"
          className={storeFieldClass}
        />
        <select
          name="sort"
          defaultValue={sort}
          aria-label="Sort"
          className={`${storeFieldClass} sm:w-40`}
        >
          <option value="newest">Newest</option>
          <option value="name">Name A–Z</option>
        </select>
        <button
          type="submit"
          className="rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
        >
          Apply
        </button>
      </form>

      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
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

      <p className="mt-5 text-xs text-[#8a8276] sm:mt-6">
        {total} puzzle{total === 1 ? "" : "s"}
        {q ? ` for “${q}”` : ""}
        {category ? ` · ${categories.find((item) => item.slug === category)?.name ?? category}` : ""}
      </p>

      {cards.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:mt-5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
          {cards.map((item) => (
            <li key={item.id} className="h-full min-w-0">
              <ProductCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyNote href="/puzzles" action="Clear filters">
            No puzzles match these filters. Try another category or clear search.
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/puzzles", query, next)} />
    </PageShell>
  );
}

const loadShop = unstable_cache(
  async (q: string, category: string, solution: string, sort: string, per: number, requestedPage: number) => {
    const where = puzzleWhere({ q, category, solution });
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
      orderBy: sort === "name" ? { name: "asc" } : { createdAt: "desc" },
      skip: (page - 1) * per,
      take: per,
    });
    return {
      pages,
      page,
      total,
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
  ["puzzle-shop-newest"],
  { revalidate: 60, tags: ["home"] },
);
