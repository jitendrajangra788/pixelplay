import type { Metadata } from "next";
import Link from "next/link";
import { EmptyNote, PageHeader, PageShell, SectionTitle } from "@/components/site/chrome";
import { ProductCard } from "@/components/site/product-card";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { storeButtonClass, storeChipClass, storeFieldClass } from "@/lib/styles";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search",
  description: "Search puzzles, categories, and media in the catalog.",
};

export default async function SearchPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const whereText = q ? { contains: q, mode: "insensitive" as const } : null;
  const [photos, videos, categories] = q
    ? await Promise.all([
        prisma.photo.findMany({
          where: { published: true, category: { active: true }, OR: [{ title: whereText! }, { description: whereText! }] },
          include: { category: true },
          orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
          take: 12,
        }),
        prisma.video.findMany({
          where: { published: true, category: { active: true }, OR: [{ title: whereText! }, { description: whereText! }] },
          include: { category: true },
          orderBy: { createdAt: "desc" },
          take: 6,
        }),
        prisma.category.findMany({
          where: { active: true, OR: [{ name: whereText! }, { description: whereText! }] },
          orderBy: { name: "asc" },
          take: 8,
        }),
      ])
    : [[], [], []];

  const hasResults = photos.length > 0 || videos.length > 0 || categories.length > 0;

  return (
    <PageShell>
      <PageHeader eyebrow="Catalog" title="Search" text="Find a puzzle, category, or video by name or keyword." />

      <form action="/search" className="mt-7 flex max-w-xl flex-col gap-2 sm:mt-8 sm:flex-row sm:items-center" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search puzzles, categories…"
          className={storeFieldClass}
          aria-label="Search"
        />
        <button type="submit" className={`${storeButtonClass} sm:shrink-0`}>
          Search
        </button>
      </form>

      {!q ? (
        <p className="mt-8 text-sm text-[#9a9080]">Enter a puzzle name, category, or keyword to get started.</p>
      ) : null}

      {q && !hasResults ? (
        <div className="mt-10">
          <EmptyNote href="/puzzles" action="Browse all puzzles">
            No matches for “{q}”. Try a shorter term or browse the full catalog.
          </EmptyNote>
        </div>
      ) : null}

      {categories.length ? (
        <section className="mt-10">
          <SectionTitle title="Categories" />
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {categories.map((category) => (
              <Link key={category.id} href={`/categories/${category.slug}`} className={`${storeChipClass} shrink-0`}>
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {photos.length ? (
        <section className="mt-10">
          <SectionTitle title="Photos" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
            {photos.map((photo) => (
              <ProductCard
                key={photo.id}
                item={{
                  id: photo.id,
                  kind: "photo",
                  title: photo.title,
                  href: `/shop/${photo.id}`,
                  image: photo.imageUrl,
                  category: photo.category.name,
                  categorySlug: photo.category.slug,
                  blurb: photo.description,
                  featured: false,
                  priceCents: null,
                  rating: 0,
                  reviewCount: 0,
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      {videos.length ? (
        <section className="mt-10">
          <SectionTitle title="Videos" />
          <ul className="space-y-3">
            {videos.map((video) => (
              <li key={video.id} className="rounded-xl border border-[#d4af37]/20 bg-[#12100c] px-4 py-3">
                <Link href={`/videos/${video.slug}`} className="text-sm font-semibold text-[#f3eee4] transition hover:text-[#e8d48a]">
                  {video.title}
                </Link>
                <p className="mt-1 text-xs text-[#7d766a]">
                  {video.category.name}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageShell>
  );
}