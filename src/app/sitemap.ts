import type { MetadataRoute } from "next";
import { blogLiveWhere } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Freq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const STATIC_PAGES: { path: string; priority: number; changeFrequency: Freq }[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/puzzles", priority: 0.9, changeFrequency: "daily" },
  { path: "/solutions", priority: 0.7, changeFrequency: "weekly" },
  { path: "/how-to-play", priority: 0.6, changeFrequency: "monthly" },
  { path: "/videos", priority: 0.6, changeFrequency: "weekly" },
  { path: "/gallery", priority: 0.5, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/shipping", priority: 0.4, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [categories, videos, posts, puzzles] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }),
    prisma.video.findMany({ where: { published: true, category: { active: true } }, select: { slug: true, updatedAt: true } }),
    prisma.blog.findMany({ where: { ...blogLiveWhere(), category: { active: true } }, select: { slug: true, updatedAt: true } }),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true } },
      select: {
        slug: true,
        updatedAt: true,
        images: { orderBy: { sortOrder: "asc" }, select: { imageUrl: true }, take: 5 },
        solution: { select: { published: true } },
      },
    }),
  ]);

  const now = new Date();
  return [
    ...STATIC_PAGES.map((page) => ({
      url: `${base}${page.path || "/"}`,
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...categories.map((item) => ({
      url: `${base}/puzzles?category=${encodeURIComponent(item.slug)}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...puzzles.flatMap((item) => [
      {
        url: `${base}/puzzles/${item.slug}`,
        lastModified: item.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.9,
        images: item.images.map((image) => absoluteUrl(image.imageUrl)),
      },
      ...(item.solution?.published
        ? [{ url: `${base}/puzzles/${item.slug}/solution`, lastModified: item.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 }]
        : []),
    ]),
    ...videos.map((item) => ({ url: `${base}/videos/${item.slug}`, lastModified: item.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...posts.map((item) => ({ url: `${base}/blog/${item.slug}`, lastModified: item.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
