import "server-only";

import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { CatalogCard, CatalogRef } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { blogLiveWhere } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import { splitList, type HomeFields } from "@/lib/home-layout";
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
  videoUrl?: string;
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

export function puzzleCard(puzzle: {
  id: string;
  name: string;
  slug: string;
  description: string;
  featured: boolean;
  priceCents: number;
  compareAtCents?: number | null;
  trackInventory?: boolean;
  stockQty?: number;
  allowBackorder?: boolean;
  lowStockAt?: number;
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
    compareAtCents: puzzle.compareAtCents ?? undefined,
    rating: rating.rating,
    reviewCount: rating.reviewCount,
    trackInventory: puzzle.trackInventory ?? false,
    stockQty: puzzle.stockQty ?? 0,
    allowBackorder: puzzle.allowBackorder ?? false,
    lowStockAt: puzzle.lowStockAt ?? 5,
  };
}

function videoCard(video: VideoWithCategory & { videoUrl?: string }): CatalogCard {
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
    videoUrl: video.videoUrl,
  };
}

async function loadSettings() {
  const settings = await prisma.setting.findUnique({ where: { id: "site" } });
  if (!settings) {
    throw new Error("Site settings are missing. Run npm run dev so the database can seed.");
  }
  return settings;
}

const getSettingsCached = unstable_cache(loadSettings, ["site-settings"], {
  revalidate: 60,
  tags: ["settings"],
});

export const getSettings = cache(getSettingsCached);

export async function getCounts() {
  const [categories, videos, photos, blogs, enquiries] = await Promise.all([
    prisma.category.count({ where: { active: true } }),
    prisma.video.count({ where: { published: true } }),
    prisma.photo.count({ where: { published: true } }),
    prisma.blog.count({ where: blogLiveWhere() }),
    prisma.enquiry.count({ where: { read: false } }),
  ]);
  return { categories, videos, photos, blogs, enquiries };
}

export async function getActiveCategories() {
  return prisma.category.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      coverImage: true,
      description: true,
      showOnHome: true,
      parentId: true,
      _count: {
        select: {
          videos: { where: { published: true } },
          photos: { where: { published: true } },
          blogs: { where: blogLiveWhere() },
        },
      },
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
          where: { id: { in: photoIds }, published: true, category: { active: true } },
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
          // stock fields are on Puzzle itself and selected by default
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

const homePuzzleSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  featured: true,
  priceCents: true,
  compareAtCents: true,
  trackInventory: true,
  stockQty: true,
  allowBackorder: true,
  lowStockAt: true,
  category: { select: { name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } },
  reviews: { select: { rating: true }, take: 20 },
} satisfies Prisma.PuzzleSelect;

/** Products the admin picked for the homepage, in their chosen order. */
async function pickedHomePuzzles(ids: string[]) {
  if (!ids.length) return [];
  const rows = await prisma.puzzle.findMany({
    where: { id: { in: ids }, published: true, category: { active: true } },
    select: homePuzzleSelect,
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

async function loadHomePage(overrides?: Partial<HomeFields>) {
  const [baseSettings, categories, solution, puzzles, posts] = await Promise.all([
    getSettings(),
    prisma.category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        coverImage: true,
        description: true,
        showOnHome: true,
        parentId: true,
      },
      take: 24,
    }),
    prisma.video.findFirst({
      where: { published: true, category: { active: true } },
      select: {
        id: true,
        title: true,
        slug: true,
        thumbnail: true,
        videoUrl: true,
        description: true,
        featured: true,
        category: { select: { name: true, slug: true } },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true } },
      select: homePuzzleSelect,
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.blog.findMany({
      where: { ...blogLiveWhere(), category: { active: true } },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        featuredImage: true,
        createdAt: true,
        category: { select: { name: true } },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 3,
    }),
  ]);

  const settings = overrides ? { ...baseSettings, ...overrides } : baseSettings;
  const puzzleCards = puzzles.map(puzzleCard);
  const picked = await pickedHomePuzzles(splitList(settings.homeFeaturedIds).slice(0, 8));
  const featured: CatalogCard[] = picked.length ? picked.map(puzzleCard) : puzzles.filter((puzzle) => puzzle.featured).map(puzzleCard);
  for (const card of picked.length ? [] : puzzleCards) {
    if (featured.length >= 8) break;
    if (featured.some((item) => catalogKey(item) === catalogKey(card))) continue;
    featured.push(card);
  }
  const seen = new Set(featured.map((item) => catalogKey(item)));
  let arrivals = puzzleCards.filter((card) => !seen.has(catalogKey(card))).slice(0, 6);

  if (featured.length < 8 || arrivals.length < 3) {
    const photos = await prisma.photo.findMany({
      where: { published: true, category: { active: true } },
      include: { category: { select: { name: true, slug: true, active: true } } },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      take: 8,
    });
    const photoCards = photos.map(photoCard);
    for (const card of photoCards) {
      if (featured.length >= 8) break;
      if (seen.has(catalogKey(card))) continue;
      featured.push(card);
      seen.add(catalogKey(card));
    }
    if (!arrivals.length) {
      arrivals = photoCards.filter((card) => !seen.has(catalogKey(card))).slice(0, 6);
    }
  }

  const productImageByCategory = new Map<string, string>();
  for (const puzzle of puzzles) {
    const image = puzzle.images[0]?.imageUrl;
    if (image && !productImageByCategory.has(puzzle.category.slug)) productImageByCategory.set(puzzle.category.slug, image);
  }
  const homePinned = categories.filter((category) => category.showOnHome);
  const stocked = categories.filter((category) => productImageByCategory.has(category.slug));
  const heroFromPuzzle = featured.find((item) => item.kind === "puzzle" && item.image)?.image || "";

  return {
    settings,
    categories: (homePinned.length ? homePinned : stocked.length ? stocked : categories)
      .slice(0, 4)
      .map((category) => ({ ...category, coverImage: category.coverImage || productImageByCategory.get(category.slug) || "" })),
    featured,
    arrivals,
    heroImage: settings.heroImage || heroFromPuzzle,
    heroAlt: featured[0]?.title || settings.siteName,
    solution: solution ? videoCard(solution) : null,
    posts,
  };
}

export const getHomePage = unstable_cache(() => loadHomePage(), ["home-page-v9"], {
  revalidate: 60,
  tags: ["home", "settings", "blog-list"],
});

export type HomePageData = Awaited<ReturnType<typeof loadHomePage>>;

/** Uncached homepage data with unpublished draft fields applied, for the admin preview. */
export function getHomePreview(draft: Partial<HomeFields>) {
  return loadHomePage(draft);
}
