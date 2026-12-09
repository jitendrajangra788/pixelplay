import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/site/cover";
import { ProductCard } from "@/components/site/product-card";
import { categoryBreadcrumb } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { excerpt, ratingOf } from "@/lib/utils";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category || !category.active) return { title: "Category" };
  return {
    title: category.seoTitle || category.name,
    description: excerpt(category.seoDescription || category.description),
    openGraph: { images: category.coverImage ? [category.coverImage] : category.bannerImage ? [category.bannerImage] : undefined },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      puzzles: {
        where: { published: true },
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          reviews: { select: { rating: true } },
        },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      },
      children: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: { select: { puzzles: { where: { published: true } } } },
        },
      },
    },
  });
  if (!category || !category.active) notFound();

  const allCategories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
  });
  const crumbs = categoryBreadcrumb(allCategories, category.id);

  const siblings = await prisma.category.findMany({
    where: {
      active: true,
      parentId: category.parentId,
      id: { not: category.id },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { name: true, slug: true },
    take: 8,
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <nav className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
        <Link href="/categories" className="hover:text-black">
          Categories
        </Link>
        {crumbs.map((crumb, index) => (
          <span key={crumb.id} className="contents">
            <span>/</span>
            {index === crumbs.length - 1 ? (
              <span className="text-neutral-800">{crumb.name}</span>
            ) : (
              <Link href={`/categories/${crumb.slug}`} className="hover:text-black">
                {crumb.name}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <div className="mt-8 grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-neutral-100">
          <Cover
            src={category.bannerImage || category.coverImage || "/media/puzzle/img_1995.webp"}
            alt=""
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
          />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">Category</p>
          <h1 className="mt-2 text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">{category.name}</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-neutral-600">{category.description}</p>
          <p className="mt-4 text-sm font-medium text-neutral-800">
            {category.puzzles.length} published puzzle{category.puzzles.length === 1 ? "" : "s"}
            {category.children.length ? ` · ${category.children.length} subcategor${category.children.length === 1 ? "y" : "ies"}` : ""}
          </p>
        </div>
      </div>

      {category.children.length ? (
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Subcategories</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {category.children.map((child) => (
              <Link
                key={child.id}
                href={`/categories/${child.slug}`}
                className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-black"
              >
                <p className="font-semibold text-black">{child.name}</p>
                <p className="mt-2 line-clamp-2 text-sm text-neutral-500">{child.description}</p>
                <p className="mt-3 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">
                  {child._count.puzzles} puzzles
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Puzzles in this shelf</h2>
          <Link href="/puzzles" className="text-sm font-medium text-neutral-500 hover:text-black">
            Shop all →
          </Link>
        </div>
        {category.puzzles.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {category.puzzles.map((puzzle) => {
              const rating = ratingOf(puzzle.reviews);
              return (
                <ProductCard
                  key={puzzle.id}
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
                    trackInventory: puzzle.trackInventory,
                    stockQty: puzzle.stockQty,
                    allowBackorder: puzzle.allowBackorder,
                    lowStockAt: puzzle.lowStockAt,
                  }}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d9c9a8] bg-[#fbf7f0] px-5 py-10 text-center">
            <p className="text-sm text-neutral-600">No published puzzles in this category yet.</p>
            <Link href="/puzzles" className="mt-4 inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]">
              Browse all puzzles
            </Link>
          </div>
        )}
      </section>

      {siblings.length ? (
        <section className="mt-14 border-t border-neutral-200 pt-10">
          <h2 className="text-lg font-semibold text-black">More in this level</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {siblings.map((item) => (
              <Link
                key={item.slug}
                href={`/categories/${item.slug}`}
                className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-black hover:text-black"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
