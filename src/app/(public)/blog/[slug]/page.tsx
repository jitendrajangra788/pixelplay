import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/site/cards";
import { PageShell } from "@/components/site/chrome";
import { Cover } from "@/components/site/cover";
import { prisma } from "@/lib/db";
import { sanitizeContent } from "@/lib/sanitize";
import type { SlugProps } from "@/lib/page-types";
import { blogLiveWhere, isBlogLive } from "@/lib/content-visibility";
import { storeGhostClass } from "@/lib/styles";
import { excerpt, formatDate, siteUrl } from "@/lib/utils";

type Props = SlugProps;

function absoluteMedia(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blog.findUnique({ where: { slug } });
  if (!post || !isBlogLive(post)) return { title: "Story" };

  const title = post.seoTitle || post.title;
  const description = excerpt(post.seoDescription || post.excerpt);
  const keywords = post.focusKeyword
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const url = `/blog/${post.slug}`;
  const image = post.featuredImage || undefined;

  return {
    title,
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      images: image ? [{ url: image, alt: post.title }] : undefined,
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
    robots: { index: true, follow: true },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await prisma.blog.findUnique({ where: { slug }, include: { category: true } });
  if (!post || !isBlogLive(post) || !post.category.active) notFound();
  const html = sanitizeContent(post.content);
  const related = await prisma.blog.findMany({
    where: {
      ...blogLiveWhere(),
      categoryId: post.categoryId,
      id: { not: post.id },
      category: { active: true },
    },
    include: { category: true },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: 3,
  });
  const pageUrl = `${siteUrl()}/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    keywords: post.focusKeyword || undefined,
    datePublished: post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    image: post.featuredImage ? [absoluteMedia(post.featuredImage)] : undefined,
    articleSection: post.category.name,
    mainEntityOfPage: pageUrl,
    url: pageUrl,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageShell narrow>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a227]">
          <Link href="/blog" className="transition hover:text-[#e8d48a]">
            Blog
          </Link>
          <span className="px-2 text-[#7d766a]">/</span>
          <span className="text-[#9a9080]">{post.category.name}</span>
        </p>
        <h1 className="page-title mt-3 max-w-3xl [text-wrap:balance]">{post.title}</h1>
        <p className="mt-4 text-sm text-[#9a9080]">{formatDate(post.createdAt)}</p>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#d7cfc2] sm:text-lg sm:leading-8">{post.excerpt}</p>

        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#1a1612] sm:mt-10 sm:rounded-3xl">
          <Cover src={post.featuredImage} alt={post.title} priority sizes="(min-width: 768px) 48rem, 100vw" />
        </div>

        <div className="richtext mx-auto max-w-3xl py-8 sm:py-12" dangerouslySetInnerHTML={{ __html: html }} />

        <div className="flex flex-wrap gap-3 border-t border-[#d4af37]/15 pb-4 pt-6">
          <Link href="/blog" className={storeGhostClass}>
            ← All posts
          </Link>
          <Link href="/puzzles" className={storeGhostClass}>
            Shop puzzles
          </Link>
        </div>
      </PageShell>

      {related.length ? (
        <PageShell>
          <section className="border-t border-[#d4af37]/15 pb-12 pt-10 sm:pb-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c9a227]">Keep reading</p>
            <h2 className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f3eee4]">
              More from {post.category.name}
            </h2>
            <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <BlogCard
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  title={item.title}
                  excerpt={item.excerpt}
                  category={item.category.name}
                  image={item.featuredImage}
                  date={item.createdAt}
                />
              ))}
            </div>
          </section>
        </PageShell>
      ) : null}
    </article>
  );
}
