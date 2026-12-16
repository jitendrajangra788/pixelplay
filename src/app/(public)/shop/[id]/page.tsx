import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/site/product-card";
import { Cover } from "@/components/site/cover";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { excerpt } from "@/lib/utils";
import { ShopActions } from "@/components/site/shop-actions";

type Props = IdProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const photo = await prisma.photo.findUnique({ where: { id } });
  if (!photo) return { title: "Puzzle" };
  return { title: photo.title, description: excerpt(photo.description || photo.title) };
}

export default async function ShopPhotoPage({ params }: Props) {
  const { id } = await params;
  const photo = await prisma.photo.findUnique({ where: { id }, include: { category: true } });
  if (!photo || !photo.published || !photo.category.active) notFound();
  const related = await prisma.photo.findMany({
    where: { published: true, categoryId: photo.categoryId, id: { not: photo.id }, category: { active: true } },
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    take: 6,
  });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm text-[#9a9080]">
        <Link href="/gallery" className="hover:text-[#9a7428]">Gallery</Link>
        <span className="px-2">/</span>
        <Link href={`/puzzles?category=${encodeURIComponent(photo.category.slug)}`} className="hover:text-[#9a7428]">{photo.category.name}</Link>
      </p>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-[1.75rem] border border-[#d4af37]/20 bg-[#1a1612]">
          <Cover src={photo.imageUrl} alt={photo.title} priority sizes="(min-width: 1024px) 45vw, 100vw" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#9a7428]">{photo.category.name}</p>
          <h1 className="mt-2 font-display text-[1.85rem] font-semibold text-[#f3eee4] sm:text-4xl">{photo.title}</h1>
          <p className="mt-3 text-sm font-medium text-emerald-700">Available</p>
          {photo.description ? <p className="mt-4 max-w-xl leading-7 text-[#9a9080]">{photo.description}</p> : null}
          <ShopActions id={photo.id} kind="photo" title={photo.title} priced={false} />
          <Link href={`/puzzles?category=${encodeURIComponent(photo.category.slug)}`} className="mt-6 inline-flex text-sm font-semibold text-[#9a7428]">
            More in {photo.category.name}
          </Link>
        </div>
      </div>
      {related.length ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#f3eee4]">Related puzzles</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                item={{
                  id: item.id,
                  kind: "photo",
                  title: item.title,
                  href: `/shop/${item.id}`,
                  image: item.imageUrl,
                  category: item.category.name,
                  categorySlug: item.category.slug,
                  blurb: item.description,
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
    </div>
  );
}
