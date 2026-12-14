import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import {
  AdminAttention,
  AdminBadge,
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { Pagination } from "@/components/site/pagination";
import { deleteBlog } from "@/lib/actions/blogs";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { blogStatusLabel } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { firstParam, formatDate, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Blog" };

type FilterId = "all" | "published" | "scheduled" | "draft" | "featured";

function blogBadgeTone(label: string): "neutral" | "ok" | "warn" {
  if (label === "Published") return "ok";
  if (label === "Scheduled") return "warn";
  return "neutral";
}

export default async function AdminBlogsPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = (firstParam(params.status) || "all") as FilterId;
  const now = new Date();

  const where: Prisma.BlogWhereInput = { AND: [] };
  const and = where.AND as Prisma.BlogWhereInput[];
  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { excerpt: { contains: q, mode: "insensitive" } },
        { focusKeyword: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (status === "draft") and.push({ published: false });
  if (status === "published") {
    and.push({ published: true, OR: [{ publishAt: null }, { publishAt: { lte: now } }] });
  }
  if (status === "scheduled") and.push({ published: true, publishAt: { gt: now } });
  if (status === "featured") and.push({ featured: true });
  if (!and.length) delete where.AND;

  const liveWhere: Prisma.BlogWhereInput = {
    published: true,
    OR: [{ publishAt: null }, { publishAt: { lte: now } }],
  };
  const scheduledWhere: Prisma.BlogWhereInput = { published: true, publishAt: { gt: now } };

  const [totalAll, liveCount, scheduledCount, draftCount, featuredCount, total] = await Promise.all([
    prisma.blog.count(),
    prisma.blog.count({ where: liveWhere }),
    prisma.blog.count({ where: scheduledWhere }),
    prisma.blog.count({ where: { published: false } }),
    prisma.blog.count({ where: { featured: true } }),
    prisma.blog.count({ where }),
  ]);

  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const posts = await prisma.blog.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const attention =
    !q && status === "all"
      ? await prisma.blog.findMany({
          where: {
            OR: [{ published: false }, { published: true, publishAt: { gt: now } }],
          },
          select: { id: true, title: true, published: true, publishAt: true },
          orderBy: { updatedAt: "desc" },
          take: 6,
        })
      : [];

  return (
    <>
      <AdminHeader
        title="Blog"
        description="Drafts stay private. Scheduled posts go live at the publish time. SEO fields power public metadata."
        action={
          <Link href="/admin/blogs/new" className={buttonClass}>
            New post
          </Link>
        }
      />

      <AdminStatGrid cols={5}>
        <AdminStat label="Posts" value={totalAll} />
        <AdminStat label="Live" value={liveCount} tone="ok" />
        <AdminStat label="Scheduled" value={scheduledCount} tone={scheduledCount ? "warn" : "neutral"} />
        <AdminStat label="Drafts" value={draftCount} tone={draftCount ? "warn" : "neutral"} />
        <AdminStat label="Featured" value={featuredCount} tone="accent" className="col-span-2 sm:col-span-1" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/blogs"
        q={q}
        placeholder="Search posts"
        hidden={{ status: status === "all" ? "" : status }}
      />

      <AdminFilterChips
        pathname="/admin/blogs"
        active={status}
        q={q}
        items={[
          { id: "all", label: "All", count: totalAll },
          { id: "published", label: "Live", count: liveCount },
          { id: "scheduled", label: "Scheduled", count: scheduledCount },
          { id: "draft", label: "Drafts", count: draftCount },
          { id: "featured", label: "Featured", count: featuredCount },
        ]}
      />

      <AdminResultMeta shown={total} total={totalAll} q={q} filter={status} clearHref="/admin/blogs" />

      {attention.length ? (
        <AdminAttention description="Drafts and scheduled posts that are not live yet.">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((post) => {
              const label = blogStatusLabel(post, now);
              return (
                <li key={post.id} className="rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5">
                  <p className="truncate text-sm font-medium text-neutral-900">{post.title}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {label}
                    {post.publishAt && label === "Scheduled" ? ` · ${formatDate(post.publishAt)}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {posts.map((post) => {
          const label = blogStatusLabel(post, now);
          return (
            <AdminListCard key={post.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-neutral-950">{post.title}</h3>
                    <AdminBadge tone={blogBadgeTone(label)}>{label}</AdminBadge>
                    {post.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {post.category.name} · Updated {formatDate(post.updatedAt)}
                  </p>
                  {post.publishAt && label === "Scheduled" ? (
                    <p className="mt-1 text-xs text-amber-800">Goes live {formatDate(post.publishAt)}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Link href={`/admin/blogs/${post.id}/edit`} className={compactGhostButtonClass}>
                    Edit
                  </Link>
                  <DeleteButton action={deleteBlog} id={post.id} />
                </div>
              </div>
            </AdminListCard>
          );
        })}
        {!posts.length ? <AdminEmpty>No posts match these filters.</AdminEmpty> : null}
      </div>

      <Pagination
        page={page}
        pages={pages}
        hrefFor={(next) => withQuery("/admin/blogs", { q, status: status === "all" ? "" : status }, next)}
      />
    </>
  );
}