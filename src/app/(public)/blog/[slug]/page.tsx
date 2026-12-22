import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/site/cards";
import { Cover } from "@/components/site/cover";
import { ReadingProgress } from "@/components/site/reading-progress";
import { ShareButtons } from "@/components/site/share-buttons";
import { prisma } from "@/lib/db";
import { sanitizeContent } from "@/lib/sanitize";
import type { SlugProps } from "@/lib/page-types";
import { blogLiveWhere, isBlogLive } from "@/lib/content-visibility";
import { storeGhostClass } from "@/lib/styles";
import { excerpt, formatDate, readingMinutes, siteUrl } from "@/lib/utils";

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

  const minutes = readingMinutes(post.content);

  return (
    <article className="relative overflow-hidden bg-[#08090B] text-[#F5F3EB]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgress targetId="story-body" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[-6rem] h-80 w-[38rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[#D4AF37]/14 blur-3xl" />

      <header className="relative mx-auto w-full max-w-3xl px-5 pt-8 sm:px-6 sm:pt-14">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#8a8276]">
          <Link href="/blog" className="font-medium text-[#c9c2b4] transition hover:text-[#f0d56a]">
            Journal
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/blog?category=${encodeURIComponent(post.category.slug)}`}
            className="font-medium text-[#c9c2b4] transition hover:text-[#f0d56a]"
          >
            {post.category.name}
          </Link>
        </nav>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f0d56a] sm:text-[11px]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f0d56a]" aria-hidden="true" />
          {post.category.name}
        </p>
        <h1 className="mt-4 font-[family-name:var(--font-syne)] text-[1.9rem] font-bold leading-[1.15] [text-wrap:balance] sm:text-[2.6rem] lg:text-5xl">
          {post.title}
        </h1>
        {post.excerpt ? (
          <p className="mt-4 border-l-2 border-[#D4AF37] pl-4 text-base leading-7 text-[#d7cfc2] sm:text-lg sm:leading-8">{post.excerpt}</p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#D4AF37]/12 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] font-[family-name:var(--font-syne)] text-sm font-bold text-[#14110a]">
              A3
            </span>
            <div className="text-xs leading-5">
              <p className="font-semibold text-[#F5F3EB]">A3 IQ Puzzle studio</p>
              <p className="text-[#9a9080]">
                <time dateTime={post.createdAt.toISOString()}>{formatDate(post.createdAt)}</time> · {minutes} min read
              </p>
            </div>
          </div>
          <ShareButtons url={pageUrl} title={post.title} image={post.featuredImage ? absoluteMedia(post.featuredImage) : undefined} label="Share this story" className="relative" align="right" />
        </div>
      </header>

      {post.featuredImage ? (
        <div className="relative mx-auto mt-8 w-full max-w-5xl px-4 sm:mt-10 sm:px-6">
          <div className="lux-card relative aspect-[16/10] overflow-hidden rounded-2xl sm:aspect-[16/9] sm:rounded-3xl">
            <Cover src={post.featuredImage} alt={post.title} priority quality={82} sizes="(min-width: 1024px) 64rem, 100vw" />
          </div>
        </div>
      ) : null}

      <div id="story-body" className="relative mx-auto w-full max-w-3xl px-5 sm:px-6">
        <div
          className="richtext py-8 text-[1.02rem] leading-8 sm:py-12 sm:text-[1.075rem] [&_h2]:font-[family-name:var(--font-syne)] [&_img]:rounded-2xl"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D4AF37]/12 pt-6">
          <Link href="/blog" className={storeGhostClass}>
            ← All stories
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#9a9080]">Enjoyed it? Pass it on</span>
            <ShareButtons url={pageUrl} title={post.title} variant="icon" label="Share this story" />
          </div>
        </div>

        <aside className="lux-card relative mt-10 overflow-hidden rounded-3xl p-6 sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f0d56a]">Put it into practice</p>
              <h2 className="mt-2 font-[family-name:var(--font-syne)] text-xl font-bold leading-snug sm:text-2xl">
                Ready for a real <span className="lux-gold-text">challenge?</span>
              </h2>
              <p className="mt-1.5 text-sm text-[#bdb7aa]">Handcrafted wooden IQ puzzles, shipped across India from Jaipur.</p>
            </div>
            <Link
              href="/puzzles"
              className="lux-shine inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-6 py-3 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
            >
              Shop puzzles <span aria-hidden="true">→</span>
            </Link>
          </div>
        </aside>
      </div>

      {related.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-16">
          <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold sm:text-3xl">
            Keep <span className="lux-gold-text">reading</span>
          </h2>
          <p className="mt-1.5 text-sm text-[#bdb7aa]">More from {post.category.name}.</p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {related.map((item) => (
              <li key={item.id} className="min-w-0">
                <BlogCard
                  href={`/blog/${item.slug}`}
                  title={item.title}
                  excerpt={item.excerpt}
                  category={item.category.name}
                  image={item.featuredImage}
                  date={item.createdAt}
                  minutes={readingMinutes(item.content)}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="pb-14 sm:pb-20" />
      )}
    </article>
  );
}
