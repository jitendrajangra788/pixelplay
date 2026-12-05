import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { prisma } from "@/lib/db";
import { storeChipClass, storeChipActiveClass, storeFieldClass } from "@/lib/styles";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, tally } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse wooden IQ puzzles by category shelf.",
};

export default async function CategoriesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const categories = await loadCategories(q);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">Shop</p>
      <h1 className="mt-2 text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">Categories</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-500">
        Add and explore many shelves — each category can hold puzzles you can shop, save, and checkout.
      </p>

      <form className="mt-6 flex max-w-xl flex-col gap-2 sm:mt-8 sm:flex-row" method="get">
        <input name="q" defaultValue={q} placeholder="Search categories" className={storeFieldClass} />
        <button className={`${q ? storeChipActiveClass : storeChipClass} sm:shrink-0`}>Search</button>
      </form>

      {categories.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              prefetch
              className="group overflow-hidden rounded-[1.35rem] border border-neutral-200 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-28px_rgba(0,0,0,0.4)]"
            >
              <span className="relative block aspect-[16/10] overflow-hidden bg-neutral-100">
                <Cover
                  src={category.coverImage || "/media/puzzle/img_1995.webp"}
                  alt=""
                  sizes="(min-width: 1024px) 33vw, 50vw"
                  className="transition duration-500 group-hover:scale-105"
                />
              </span>
              <span className="block p-5">
                <span className="block text-lg font-semibold text-black">{category.name}</span>
                <span className="mt-2 line-clamp-2 block text-sm leading-6 text-neutral-500">{category.description}</span>
                <span className="mt-3 block text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">
                  {tally(category._count.puzzles, "puzzle", "puzzles")}
                  {category._count.photos || category._count.videos
                    ? ` · ${tally(category._count.photos, "photo", "photos")}`
                    : ""}
                </span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-10 rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10 text-sm text-neutral-500">
          No categories match that search.
        </p>
      )}
    </div>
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
          : {}),
      },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            puzzles: { where: { published: true } },
            photos: true,
            videos: { where: { published: true } },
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
      _count: category._count,
    }));
  },
  ["category-shelves"],
  { revalidate: 60, tags: ["home"] },
);
