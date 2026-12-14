import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/site/cover";
import { EmptyNote, PageShell, SectionTitle } from "@/components/site/chrome";
import { ProductCard } from "@/components/site/product-card";
import { categoryBreadcrumb } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { excerpt, ratingOf, tally } from "@/lib/utils";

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
    <PageShell>
      <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#9a9080]" aria-label="Breadcrumb">
        <Link href="/categories" className="transition hover:text-[#e8d48a]">
          Categories
        </Link>
        {crumbs.map((crumb, index) => (
          <span key={crumb.id} className="contents">
            <span aria-hidden className="text-[#7d766a]">
              /
            </span>
            {index === crumbs.length - 1 ? (
              <span className="text-[#d7cfc2]">{crumb.name}</span>
            ) : (
              <Link href={`/categories/${crumb.slug}`} className="transition hover:text-[#e8d48a]">
                {crumb.name}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <div className="mt-8 grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-[#1a1612] sm:rounded-[1.5rem]">
          <Cover
            src={category.bannerImage || category.coverImage || "/media/puzzle/img_1995.webp"}
            alt=""
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
          />
        </div>
        <div className="min-w-0">
          <p className="page-eyebrow">Collection</p>
          <h1 className="page-title mt-2.5 [text-wrap:balance] sm:mt-3">{category.name}</h1>
          <p className="page-lead mt-3 max-w-xl sm:mt-3.5">{category.description}</p>
          <p className="mt-4 text-sm font-medium text-[#7d766a]">
            {tally(category.puzzles.length, "puzzle", "puzzles")}
            {category.children.length
              ? ` · ${tally(category.children.length, "subcategory", "subcategories")}`
              : ""}
          </p>
        </div>
      </div>

      {category.children.length ? (
        <section className="mt-12 sm:mt-14">
          <SectionTitle title="Subcategories" text="Narrow down within this collection." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {category.children.map((child) => (
              <Link
                key={child.id}
                href={`/categories/${child.slug}`}
                className="rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5 transition hover:-translate-y-0.5 hover:border-[#c9a227]/50"
              >
                <p className="font-semibold text-[#f3eee4]">{child.name}</p>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#9a9080]">{child.description}</p>
                <p className="mt-3 text-xs font-medium uppercase tracking-[0.14em] text-[#7d766a]">
                  {tally(child._count.puzzles, "puzzle", "puzzles")}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-12 sm:mt-14">
        <SectionTitle title="Puzzles here" href="/puzzles" action="Shop all →" />
        {category.puzzles.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
          <EmptyNote href="/puzzles" action="Browse all puzzles">
            No published puzzles in this category yet.
          </EmptyNote>
        )}
      </section>

      {siblings.length ? (
        <section className="mt-12 border-t border-[#d4af37]/15 pt-10 sm:mt-14">
          <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold text-[#f3eee4]">Related collections</h2>
          <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {siblings.map((item) => (
              <Link
                key={item.slug}
                href={`/categories/${item.slug}`}
                className="shrink-0 rounded-full border border-[#d4af37]/25 bg-[#12100c] px-4 py-2 text-sm font-medium text-[#d7cfc2] transition hover:border-[#d4af37]/50 hover:text-[#e8d48a]"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </PageShell>
  );
}