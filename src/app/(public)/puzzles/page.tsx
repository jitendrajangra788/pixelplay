import type { Metadata } from "next";
import { Pagination } from "@/components/site/pagination";
import { ProductCard } from "@/components/site/product-card";
import { prisma } from "@/lib/db";
import { puzzleCardInclude, puzzleWhere } from "@/lib/puzzle-query";
import type { SearchProps } from "@/lib/page-types";
import { storeFieldClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, ratingOf, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All puzzles",
  description: "Browse puzzles, filter by category and difficulty, and open the ones that have a solution.",
};

export default async function PuzzlesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const difficulty = firstParam(params.difficulty);
  const solution = firstParam(params.solution);
  const sort = firstParam(params.sort) === "name" ? "name" : "newest";
  const per = firstParam(params.per) === "48" ? 48 : 24;
  const where = puzzleWhere({ q, category, difficulty, solution });
  const [total, categories] = await Promise.all([
    prisma.puzzle.count({ where }),
    prisma.category.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);
  const pages = pageCount(total, per);
  const page = Math.min(parsePage(params.page), pages);
  const puzzles = await prisma.puzzle.findMany({
    where,
    include: puzzleCardInclude,
    orderBy: sort === "name" ? { name: "asc" } : { createdAt: "desc" },
    skip: (page - 1) * per,
    take: per,
  });
  const query = { q, category, difficulty, solution, sort: sort === "name" ? "name" : undefined, per: per === 48 ? "48" : undefined };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-[#172044]">All puzzles</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5d6b88]">Search the catalog, then open a puzzle or its solution.</p>
      <form className="mt-6 grid gap-3 rounded-2xl border border-[#e7e9f2] bg-white p-4 md:grid-cols-6" method="get">
        <input name="q" defaultValue={q} placeholder="Search by name" className={`${storeFieldClass} md:col-span-2`} />
        <select name="category" defaultValue={category} className={storeFieldClass}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>{item.name}</option>
          ))}
        </select>
        <select name="difficulty" defaultValue={difficulty} className={storeFieldClass}>
          <option value="">Any difficulty</option>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => (
            <option key={level} value={level}>{level}</option>
          ))}
        </select>
        <select name="solution" defaultValue={solution} className={storeFieldClass}>
          <option value="">Any solution</option>
          <option value="yes">Solution available</option>
          <option value="no">No solution yet</option>
        </select>
        <select name="sort" defaultValue={sort} className={storeFieldClass}>
          <option value="newest">Newest</option>
          <option value="name">A to Z</option>
        </select>
        <select name="per" defaultValue={String(per)} className={storeFieldClass}>
          <option value="24">24 per page</option>
          <option value="48">48 per page</option>
        </select>
        <button className="rounded-full bg-[#c6a15b] px-4 py-2.5 text-sm font-semibold text-white md:col-span-1">Apply</button>
      </form>
      <p className="mt-4 text-sm text-[#5d6b88]">{total} {total === 1 ? "puzzle" : "puzzles"}</p>
      {puzzles.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {puzzles.map((puzzle) => {
            const rating = ratingOf(puzzle.reviews);
            return (
              <li key={puzzle.id}>
                <ProductCard
                  item={{
                    id: puzzle.id,
                    kind: "puzzle",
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
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 rounded-2xl border border-dashed border-[#e1e4ef] bg-white px-5 py-10 text-sm text-[#5d6b88]">No puzzles match these filters.</p>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/puzzles", query, next)} />
    </div>
  );
}
