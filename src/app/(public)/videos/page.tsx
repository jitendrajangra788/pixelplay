import type { Metadata } from "next";
import Link from "next/link";
import { VideoCard } from "@/components/site/cards";
import { EmptyNote, PageHeader, PageShell } from "@/components/site/chrome";
import { Pagination } from "@/components/site/pagination";
import { PUBLIC_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { storeChipActiveClass, storeChipClass, storeFieldClass, storeGhostClass } from "@/lib/styles";
import type { SearchProps } from "@/lib/page-types";
import { cn, firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Videos",
  description: "Solution films and shop videos from the studio.",
};

export default async function VideosPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const where = {
    published: true,
    category: { active: true, ...(category ? { slug: category } : {}) },
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [total, categories] = await Promise.all([
    prisma.video.count({ where }),
    prisma.category.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);
  const pages = pageCount(total, PUBLIC_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const videos = await prisma.video.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * PUBLIC_PAGE_SIZE,
    take: PUBLIC_PAGE_SIZE,
  });

  return (
    <PageShell>
      <PageHeader
        eyebrow="Watch"
        title="Videos"
        text="Solution walkthroughs and shop clips from A3 IQ Puzzle."
      />

      <form
        className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-3 sm:mt-8 sm:flex-row sm:items-center sm:p-3.5"
        method="get"
      >
        {category ? <input type="hidden" name="category" value={category} /> : null}
        <input name="q" defaultValue={q} placeholder="Search videos" className={storeFieldClass} aria-label="Search videos" />
        <button type="submit" className={`${storeGhostClass} sm:shrink-0`}>
          Search
        </button>
      </form>

      <div className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1 sm:mt-7 sm:flex-wrap sm:overflow-visible">
        <Link href={withQuery("/videos", { q })} className={cn("shrink-0", !category ? storeChipActiveClass : storeChipClass)}>
          All
        </Link>
        {categories.map((item) => (
          <Link
            key={item.slug}
            href={withQuery("/videos", { q, category: item.slug })}
            className={cn("shrink-0", category === item.slug ? storeChipActiveClass : storeChipClass)}
          >
            {item.name}
          </Link>
        ))}
      </div>

      {videos.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 sm:mt-10 lg:grid-cols-3">
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              href={`/videos/${video.slug}`}
              title={video.title}
              category={video.category.name}
              image={video.thumbnail}
              videoUrl={video.videoUrl}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyNote href="/puzzles" action="Browse puzzles">
            No videos match this filter. Try another category or clear your search.
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/videos", { q, category }, next)} />
    </PageShell>
  );
}