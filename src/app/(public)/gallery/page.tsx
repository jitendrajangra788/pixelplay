import type { Metadata } from "next";
import Link from "next/link";
import { EmptyNote, PageHeader, PageShell, SearchPanel } from "@/components/site/chrome";
import { GalleryGrid } from "@/components/site/gallery";
import { Pagination } from "@/components/site/pagination";
import { PUBLIC_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { storeChipActiveClass, storeChipClass, storeFieldClass, storeGhostClass } from "@/lib/styles";
import type { SearchProps } from "@/lib/page-types";
import { cn, firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Gallery",
  alternates: { canonical: "/gallery" },
  description: "Photos from events, setups, and the puzzle studio.",
};

export default async function GalleryPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const where = {
    published: true,
    category: { active: true, ...(category ? { slug: category } : {}) },
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [total, categories] = await Promise.all([
    prisma.photo.count({ where }),
    prisma.category.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);
  const pages = pageCount(total, PUBLIC_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const photos = await prisma.photo.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * PUBLIC_PAGE_SIZE,
    take: PUBLIC_PAGE_SIZE,
  });

  return (
    <PageShell>
      <PageHeader
        eyebrow="Stills"
        title="Photo gallery"
        text="Browse published photos by category. Tap a still to open the full image."
      />

      <SearchPanel className="mt-7 max-w-xl sm:mt-8">
        <form className="flex flex-col gap-2 sm:flex-row sm:items-center" method="get">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <input name="q" defaultValue={q} placeholder="Search photos" className={storeFieldClass} aria-label="Search photos" />
          <button type="submit" className={`${storeGhostClass} sm:shrink-0`}>
            Search
          </button>
        </form>
      </SearchPanel>

      <div className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1 sm:mt-7 sm:flex-wrap sm:overflow-visible">
        <Link href={withQuery("/gallery", { q })} className={cn("shrink-0", !category ? storeChipActiveClass : storeChipClass)}>
          All
        </Link>
        {categories.map((item) => (
          <Link
            key={item.slug}
            href={withQuery("/gallery", { q, category: item.slug })}
            className={cn("shrink-0", category === item.slug ? storeChipActiveClass : storeChipClass)}
          >
            {item.name}
          </Link>
        ))}
      </div>

      {photos.length ? (
        <div className="mt-8 sm:mt-10">
          <GalleryGrid
            items={photos.map((photo) => ({
              id: photo.id,
              title: photo.title,
              description: photo.description,
              imageUrl: photo.imageUrl,
              category: photo.category.name,
            }))}
          />
        </div>
      ) : (
        <div className="mt-10">
          <EmptyNote href="/puzzles" action="Browse shop">
            No photos match this filter. Try another category or clear your search.
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/gallery", { q, category }, next)} />
    </PageShell>
  );
}