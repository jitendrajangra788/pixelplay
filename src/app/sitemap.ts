import type { MetadataRoute } from "next";
import { blogLiveWhere } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [categories, videos, posts, puzzles] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }),
    prisma.video.findMany({ where: { published: true, category: { active: true } }, select: { slug: true, updatedAt: true } }),
    prisma.blog.findMany({ where: { ...blogLiveWhere(), category: { active: true } }, select: { slug: true, updatedAt: true } }),
    prisma.puzzle.findMany({ where: { published: true, category: { active: true } }, select: { slug: true, updatedAt: true } }),
  ]);

  return [
    "",
    "/puzzles",
    "/solutions",
    "/how-to-play",
    "/videos",
    "/gallery",
    "/about",
    "/blog",
    "/faq",
    "/contact",
  ].map((path) => ({ url: `${base}${path || "/"}`, lastModified: new Date() })).concat(
    categories.map((item) => ({
      url: `${base}/puzzles?category=${encodeURIComponent(item.slug)}`,
      lastModified: item.updatedAt,
    })),
    videos.map((item) => ({ url: `${base}/videos/${item.slug}`, lastModified: item.updatedAt })),
    posts.map((item) => ({ url: `${base}/blog/${item.slug}`, lastModified: item.updatedAt })),
    puzzles.flatMap((item) => [
      { url: `${base}/puzzles/${item.slug}`, lastModified: item.updatedAt },
      { url: `${base}/puzzles/${item.slug}/solution`, lastModified: item.updatedAt },
    ]),
  );
}
