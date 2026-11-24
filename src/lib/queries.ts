import "server-only";

import type { CatalogCard, CatalogRef } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { ratingOf } from "@/lib/utils";

type PhotoWithCategory = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: { name: string; slug: string; active: boolean };
};

type VideoWithCategory = {
  id: string;
  title: string;
  slug: string;
  thumbnail: string;
  description: string;
  featured: boolean;
  category: { name: string; slug: string };
};

function photoCard(photo: PhotoWithCategory): CatalogCard {
  return {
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
  };
}

function puzzleCard(puzzle: {
  id: string;
  name: string;
  slug: string;
  description: string;
  featured: boolean;
  priceCents: number;
  category: { name: string; slug: string };
  images: { imageUrl: string }[];
  reviews: { rating: number }[];
}): CatalogCard {
  const rating = ratingOf(puzzle.reviews);
  return {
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
  };
}

function videoCard(video: VideoWithCategory): CatalogCard {
  return {
    id: video.id,
    kind: "video",
    title: video.title,
    href: `/videos/${video.slug}`,
    image: video.thumbnail,
    category: video.category.name,
    categorySlug: video.category.slug,
    blurb: video.description,
    featured: video.featured,
    priceCents: null,
    rating: 0,
    reviewCount: 0,
  };
}

export async function getSettings() {
  const settings = await prisma.setting.findUnique({ where: { id: "site" } });
  if (!settings) {
    throw new Error("Site settings are missing. Run npm run dev so the database can seed.");
  }
  return settings;
}

export async function getCounts() {
  const [categories, videos, photos, blogs, enquiries] = await Promise.all([
    prisma.category.count({ where: { active: true } }),
    prisma.video.count({ where: { published: true } }),
    prisma.photo.count(),
    prisma.blog.count({ where: { published: true } }),
    prisma.enquiry.count({ where: { read: false } }),
  ]);
  return { categories, videos, photos, blogs, enquiries };
}

export async function getActiveCategories() {
  return prisma.category.findMany({
    where: { active: true },
    orderBy: [{ videos: { _count: "desc" } }, { name: "asc" }],
    include: {
      _count: { select: { videos: { where: { published: true } }, photos: true, blogs: { where: { published: true } } } },
    },
  });
}

const videoInclude = { category: true } as const;

export async function getCatalogCards(refs: CatalogRef[]) {
  const photoIds = refs.filter((item) => item.kind === "photo").map((item) => item.id);
  const videoIds = refs.filter((item) => item.kind === "video").map((item) => item.id);
  const puzzleIds = refs.filter((item) => item.kind === "puzzle").map((item) => item.id);
  const [photos, videos, puzzles] = await Promise.all([
    photoIds.length
      ? prisma.photo.findMany({
          where: { id: { in: photoIds }, category: { active: true } },
          include: { category: true },
        })
      : [],
    videoIds.length
      ? prisma.video.findMany({
          where: { id: { in: videoIds }, published: true, category: { active: true } },
          include: videoInclude,
        })
      : [],
    puzzleIds.length
      ? prisma.puzzle.findMany({
          where: { id: { in: puzzleIds }, published: true, category: { active: true } },
          include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 }, reviews: { select: { rating: true } } },
        })
      : [],
  ]);
  const cards = new Map<string, CatalogCard>();
  for (const photo of photos) cards.set(catalogKey({ kind: "photo", id: photo.id }), photoCard(photo));
  for (const video of videos) cards.set(catalogKey({ kind: "video", id: video.id }), videoCard(video));
  for (const puzzle of puzzles) cards.set(catalogKey({ kind: "puzzle", id: puzzle.id }), puzzleCard(puzzle));
  return refs.flatMap((item) => {
    const card = cards.get(catalogKey(item));
    return card ? [card] : [];
  });
}

export async function getHomePage() {
  const [settings, categories, photos, heroPhoto, solution, puzzles] = await Promise.all([
    getSettings(),
    getActiveCategories(),
    prisma.photo.findMany({
      where: { category: { active: true } },
      include: { category: true },
      orderBy: { createdAt: "desc" },
      take: 18,
    }),
    prisma.photo.findFirst({
      where: { category: { slug: "iq-puzzles", active: true } },
      include: { category: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.video.findFirst({
      where: { published: true, category: { active: true } },
      include: videoInclude,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true } },
      include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 }, reviews: { select: { rating: true } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 12,
    }),
  ]);

  const featured: CatalogCard[] = puzzles.filter((puzzle) => puzzle.featured).map(puzzleCard);
  if (!featured.length) featured.push(...puzzles.slice(0, 6).map(puzzleCard));
  const seen = new Set(featured.map((item) => catalogKey(item)));
  const photoCards = photos.map(photoCard);
  for (const card of photoCards) {
    if (featured.length >= 6) break;
    featured.push(card);
    seen.add(catalogKey(card));
  }
  const puzzleArrivals = puzzles.map(puzzleCard).filter((card) => !seen.has(catalogKey(card))).slice(0, 6);
  const arrivals = puzzleArrivals.length ? puzzleArrivals : photoCards.filter((card) => !seen.has(catalogKey(card))).slice(0, 6);
  const puzzleCategory = categories.find((category) => category.slug === "iq-puzzles");
  const otherCategories = categories.filter((category) => category.slug !== "iq-puzzles");

  return {
    settings,
    categories: [...(puzzleCategory ? [puzzleCategory] : []), ...otherCategories].slice(0, 6),
    featured,
    arrivals,
    heroImage: settings.heroImage || heroPhoto?.imageUrl || photos[0]?.imageUrl || "",
    heroAlt: heroPhoto?.title || photos[0]?.title || settings.siteName,
    solution: solution ? videoCard(solution) : null,
  };
}
