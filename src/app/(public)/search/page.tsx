import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/site/product-card";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { storeFieldClass } from "@/lib/styles";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const whereText = q
    ? { contains: q, mode: "insensitive" as const }
    : null;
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

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold sm:text-4xl text-[#172044]">Search</h1>
      <form action="/search" className="mt-5 flex max-w-xl gap-2">
        <input name="q" defaultValue={q} placeholder="Search puzzles" className={storeFieldClass} />
        <button className="rounded-full bg-[#c6a15b] px-4 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>
      {!q ? <p className="mt-8 text-sm text-[#5d6b88]">Type a puzzle, category, or solution name.</p> : null}
      {q && !photos.length && !videos.length && !categories.length ? (
        <p className="mt-8 text-sm text-[#5d6b88]">No matches for “{q}”.</p>
      ) : null}
      {categories.length ? (
        <div className="mt-8 flex flex-wrap gap-2">
          {categories.map((category) => (
            <Link key={category.id} href={`/categories/${category.slug}`} className="rounded-full border border-[#e4e7f2] bg-white px-3 py-1.5 text-sm text-[#172044] hover:border-[#9a7428]">
              {category.name}
            </Link>
          ))}
        </div>
      ) : null}
      {photos.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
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
      ) : null}
      {videos.length ? (
        <ul className="mt-8 space-y-2">
          {videos.map((video) => (
            <li key={video.id}>
              <Link href={`/videos/${video.slug}`} className="text-sm font-semibold text-[#172044] hover:text-[#9a7428]">
                {video.title}
              </Link>
              <p className="text-xs text-[#6b7694]">Solution · {video.category.name}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
