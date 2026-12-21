import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { BlogCard } from "@/components/site/cards";
import { EmptyNote, PageHeader, PageShell, SearchPanel } from "@/components/site/chrome";
import { Pagination } from "@/components/site/pagination";
import { PUBLIC_PAGE_SIZE } from "@/lib/constants";
import { blogLiveWhere } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { storeChipActiveClass, storeChipClass, storeFieldClass, storeGhostClass } from "@/lib/styles";
import { cn, firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog",
  alternates: { canonical: "/blog" },
  description: "Puzzle notes, guides, and new arrivals.",
};

export default async function BlogPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const [{ pages, page, posts }, categories] = await Promise.all([
    loadPosts(q, category, parsePage(params.page)),
    prisma.category.findMany({
      where: { active: true, blogs: { some: blogLiveWhere() } },
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
  ]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Stories"
        title="Blog"
        text="Puzzle notes, solution tips, and workshop news from A3 IQ Puzzle."
      />

      <SearchPanel className="mt-7 max-w-xl sm:mt-8">
        <form className="flex flex-col gap-2 sm:flex-row sm:items-center" method="get">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <input name="q" defaultValue={q} placeholder="Search posts" className={storeFieldClass} aria-label="Search blog" />
          <button type="submit" className={`${storeGhostClass} sm:shrink-0`}>
            Search
          </button>
        </form>
      </SearchPanel>

      {categories.length ? (
        <div className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1 sm:mt-7 sm:flex-wrap sm:overflow-visible">
          <Link href={withQuery("/blog", { q })} className={cn("shrink-0", !category ? storeChipActiveClass : storeChipClass)}>
            All
          </Link>
          {categories.map((item) => (
            <Link
              key={item.slug}
              href={withQuery("/blog", { q, category: item.slug })}
              className={cn("shrink-0", category === item.slug ? storeChipActiveClass : storeChipClass)}
            >
              {item.name}
            </Link>
          ))}
        </div>
      ) : null}

      {posts.length ? (
        <div className="mt-8 grid gap-8 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {posts.map((post) => (
            <BlogCard
              key={post.id}
              href={`/blog/${post.slug}`}
              title={post.title}
              excerpt={post.excerpt}
              category={post.category.name}
              image={post.featuredImage}
              date={post.createdAt}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyNote href="/puzzles" action="Browse puzzles">
            {q || category ? "No posts match that filter. Try another category or clear search." : "No published posts yet. New stories from the admin blog editor will appear here."}
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/blog", { q, category }, next)} />
    </PageShell>
  );
}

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
      posts: posts.map((post) => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        featuredImage: post.featuredImage,
        createdAt: post.createdAt,
        category: { name: post.category.name },
      })),
    };
  },
  ["blog-list-v3"],
  { revalidate: 30, tags: ["home", "blog-list"] },
);
