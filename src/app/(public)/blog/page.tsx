import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { BlogCard } from "@/components/site/cards";
import { Cover } from "@/components/site/cover";
import { EmptyNote } from "@/components/site/chrome";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { Pagination } from "@/components/site/pagination";
import { PUBLIC_PAGE_SIZE } from "@/lib/constants";
import { blogLiveWhere } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { cn, firstParam, formatDate, pageCount, parsePage, readingMinutes, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog",
  alternates: { canonical: "/blog" },
  description: "Puzzle notes, guides, and new arrivals.",
};

export default async function BlogPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const [{ pages, page, posts, total }, categories, allCount] = await Promise.all([
    loadPosts(q, category, parsePage(params.page)),
    prisma.category.findMany({
      where: { active: true, blogs: { some: blogLiveWhere() } },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, _count: { select: { blogs: { where: blogLiveWhere() } } } },
    }),
    prisma.blog.count({ where: { ...blogLiveWhere(), category: { active: true } } }),
  ]);
  const filtering = Boolean(q || category);
  const featured = !filtering && page === 1 && posts.length > 1 ? posts[0] : null;
  const grid = featured ? posts.slice(1) : posts;
  const activeName = categories.find((item) => item.slug === category)?.name;

  return (
    <div className="relative overflow-hidden bg-[#08090B] text-[#F5F3EB]">
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-6rem] h-80 w-[38rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[#D4AF37]/16 blur-3xl" />
        </div>
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-8 pt-10 text-center sm:px-6 sm:pb-10 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f0d56a] sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f0d56a]" aria-hidden="true" />
            Stories &amp; guides
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-syne)] text-[2.15rem] font-bold leading-[1.1] sm:text-5xl lg:text-[3.4rem]">
            The A3 <span className="lux-gold-text">Journal</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-7 text-[#c9c2b4]">
            Puzzle notes, solving tips and workshop news from the A3 IQ Puzzle studio in Jaipur.
          </p>

          <form method="get" className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#12100c]/90 p-1.5 pl-4 shadow-[0_20px_50px_-30px_rgba(212,175,55,0.5)] focus-within:border-[#D4AF37]/70">
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 shrink-0 text-[#9a9080]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="9" cy="9" r="5.5" />
              <path d="M13.5 13.5 17 17" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search stories…"
              aria-label="Search blog"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#f3eee4] outline-none placeholder:text-[#8a8276]"
            />
            <button
              type="submit"
              className="lux-shine h-10 shrink-0 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
            >
              Search
            </button>
          </form>

          <p className="mt-4 text-xs text-[#8a8276]">
            {allCount} {allCount === 1 ? "story" : "stories"} · {categories.length} {categories.length === 1 ? "topic" : "topics"}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        {categories.length ? (
          <nav
            aria-label="Blog topics"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            <Link href={withQuery("/blog", { q })} aria-current={!category ? "page" : undefined} className={cn(chipClass, !category ? chipActive : chipIdle)}>
              All stories <span className={countClass}>{allCount}</span>
            </Link>
            {categories.map((item) => (
              <Link
                key={item.slug}
                href={withQuery("/blog", { q, category: item.slug })}
                aria-current={category === item.slug ? "page" : undefined}
                className={cn(chipClass, category === item.slug ? chipActive : chipIdle)}
              >
                {item.name} <span className={countClass}>{item._count.blogs}</span>
              </Link>
            ))}
          </nav>
        ) : null}

        {filtering ? (
          <p className="mt-6 text-center text-sm text-[#b7aea0]">
            {total} {total === 1 ? "story" : "stories"}
            {q ? (
              <>
                {" "}for <span className="font-semibold text-[#f3eee4]">“{q}”</span>
              </>
            ) : null}
            {activeName ? (
              <>
                {" "}in <span className="font-semibold text-[#f3eee4]">{activeName}</span>
              </>
            ) : null}
            <Link href="/blog" className="ml-2 text-xs font-semibold text-[#e4c65a] underline-offset-4 hover:underline">
              Clear
            </Link>
          </p>
        ) : null}

        {featured ? (
          <Link
            href={`/blog/${featured.slug}`}
            className="lux-card group mt-8 grid overflow-hidden rounded-3xl sm:mt-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-[#14110e] lg:aspect-auto lg:min-h-[22rem]">
              <Cover
                src={featured.featuredImage}
                alt=""
                priority
                quality={80}
                sizes="(min-width: 1024px) 36rem, 100vw"
                className="transition duration-700 group-hover:scale-[1.04]"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#14110a] shadow-lg">
                ★ Featured
              </span>
            </div>
            <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9a9080]">
                <span className="font-semibold uppercase tracking-[0.16em] text-[#f0d56a]">{featured.category}</span>
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#d4af37]/60" />
                <time dateTime={new Date(featured.createdAt).toISOString()}>{formatDate(featured.createdAt)}</time>
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#d4af37]/60" />
                {featured.minutes} min read
              </p>
              <h2 className="mt-3 font-[family-name:var(--font-syne)] text-2xl font-bold leading-tight text-[#F5F3EB] transition group-hover:text-[#f0d56a] sm:text-3xl lg:text-[2.1rem]">
                {featured.title}
              </h2>
              <p className="mt-3 line-clamp-4 text-sm leading-7 text-[#bdb7aa] sm:text-[0.95rem]">{featured.excerpt}</p>
              <span className="lux-shine mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-sm font-semibold text-[#1a1408]">
                Read story <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        ) : null}

        {grid.length ? (
          <>
            {featured ? (
              <div className="mt-12 flex items-end justify-between gap-4 sm:mt-14">
                <div>
                  <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
                  <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold sm:text-3xl">
                    Latest <span className="lux-gold-text">stories</span>
                  </h2>
                </div>
              </div>
            ) : null}
            <ul className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6", featured ? "mt-6" : "mt-8 sm:mt-10")}>
              {grid.map((post) => (
                <li key={post.id} className="min-w-0">
                  <BlogCard
                    href={`/blog/${post.slug}`}
                    title={post.title}
                    excerpt={post.excerpt}
                    category={post.category}
                    image={post.featuredImage}
                    date={post.createdAt}
                    minutes={post.minutes}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : !featured ? (
          <div className="mt-10">
            <EmptyNote href={filtering ? "/blog" : "/puzzles"} action={filtering ? "Clear search" : "Browse puzzles"}>
              {filtering ? "No stories match that search. Try another topic or clear the search." : "No stories yet — new posts from the studio will appear here."}
            </EmptyNote>
          </div>
        ) : null}

        <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/blog", { q, category }, next)} />

        <section className="lux-card relative mt-14 overflow-hidden rounded-3xl p-6 sm:mt-16 sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f0d56a]">Newsletter</p>
              <h2 className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold leading-tight sm:text-3xl">
                New stories &amp; puzzle drops, <span className="lux-gold-text">first</span>
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-[#bdb7aa]">
                One short email when a new puzzle, solving guide or subscriber offer lands. No spam, unsubscribe anytime.
              </p>
            </div>
            <NewsletterForm source="blog" id="blog-newsletter-email" showLabel={false} className="" />
          </div>
        </section>
      </div>
    </div>
  );
}

const chipClass =
  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60";
const chipIdle = "border-[#d4af37]/30 bg-[#12100c] text-[#e8e2d6] hover:border-[#d4af37]/60 hover:text-[#e8d48a]";
const chipActive = "border-transparent bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408] [&>span]:bg-[#1a1408]/15 [&>span]:text-[#1a1408]";
const countClass = "rounded-full bg-[#d4af37]/12 px-1.5 text-[11px] font-semibold text-[#d4af37]";

const loadPosts = unstable_cache(
  async (q: string, category: string, requestedPage: number) => {
    const where = {
      ...blogLiveWhere(),
      category: { active: true, ...(category ? { slug: category } : {}) },
      ...(q
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: q, mode: "insensitive" as const } },
                  { excerpt: { contains: q, mode: "insensitive" as const } },
                ],
              },
            ],
          }
        : {}),
    };
    const total = await prisma.blog.count({ where });
    const pages = pageCount(total, PUBLIC_PAGE_SIZE);
    const page = Math.min(requestedPage, pages);
    const posts = await prisma.blog.findMany({
      where,
      include: { category: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PUBLIC_PAGE_SIZE,
      take: PUBLIC_PAGE_SIZE,
    });
    return {
      pages,
      page,
      total,
      posts: posts.map((post) => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        featuredImage: post.featuredImage,
        createdAt: post.createdAt,
        category: post.category.name,
        minutes: readingMinutes(post.content),
      })),
    };
  },
  ["blog-list-v4"],
  { revalidate: 30, tags: ["home", "blog-list"] },
);
