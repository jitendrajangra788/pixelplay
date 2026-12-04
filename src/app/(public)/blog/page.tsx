import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { EmptyNote } from "@/components/site/chrome";
import { Pagination } from "@/components/site/pagination";
import { PUBLIC_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog",
  description: "Puzzle notes, guides and new arrivals.",
};

export default async function BlogPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const where = {
    published: true,
    category: { active: true },
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { excerpt: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const total = await prisma.blog.count({ where });
  const pages = pageCount(total, PUBLIC_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const posts = await prisma.blog.findMany({
    where,
    include: { category: true },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PUBLIC_PAGE_SIZE,
    take: PUBLIC_PAGE_SIZE,
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl md:text-5xl">Blog</h1>
      <p className="mt-3 max-w-2xl text-sm text-neutral-500 sm:text-base">Puzzle notes, guides and new arrivals. Sample posts shown.</p>

      {posts.length ? (
        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article key={post.id} className="group flex h-full flex-col">
              <Link href={`/blog/${post.slug}`} className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
                <Cover src={post.featuredImage} alt="" className="transition duration-500 group-hover:scale-105" />
              </Link>
              <p className="mt-4 text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">{post.category.name}</p>
              <Link href={`/blog/${post.slug}`} className="mt-2 text-xl font-semibold tracking-tight text-black group-hover:opacity-70">
                {post.title}
              </Link>
              <Link href={`/blog/${post.slug}`} className="mt-4 text-sm text-neutral-500 transition group-hover:text-black">
                Read more →
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyNote>No posts match that search.</EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/blog", { q }, next)} />
    </div>
  );
}
