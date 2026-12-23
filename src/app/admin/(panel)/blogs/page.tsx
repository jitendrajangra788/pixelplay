import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import {
  AdminAttention,
  AdminBadge,
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminPagination,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { deleteBlog } from "@/lib/actions/blogs";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { blogStatusLabel } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { cn, firstParam, formatDate, isUploadedMedia, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Blog" };

type FilterId = "all" | "published" | "scheduled" | "draft" | "featured";

function blogBadgeTone(label: string): "neutral" | "ok" | "warn" {
  if (label === "Published") return "ok";
  if (label === "Scheduled") return "warn";
  return "neutral";
}

function contentHasVideo(html: string) {
  return /<(iframe|video)\b/i.test(html) || /youtube\.com|youtu\.be|vimeo\.com/i.test(html);
}

function contentHasPhoto(html: string) {
  return /<img\b/i.test(html);
}

export default async function AdminBlogsPage({ searchParams }: SearchProps) {
  await requirePermission("content:write");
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
        description="Write posts with photos & videos in the body. Drafts stay private; scheduled posts go live automatically."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/blogs/new"
              className={cn(buttonClass, "inline-flex items-center gap-1.5")}
            >
              New post
            </Link>
          </div>
        }
      />

      <div className="mb-4 rounded-2xl border border-[#e8d48a]/70 bg-gradient-to-r from-[#fffbeb] to-white px-4 py-3.5">
        <p className="text-sm font-semibold text-neutral-950">Photos & videos in posts</p>
        <p className="mt-1 text-xs leading-5 text-neutral-600">
          Open a post → toolbar <span className="font-semibold text-[#8f7320]">Photo</span> (file + edit) /{" "}
          <span className="font-semibold text-[#8f7320]">Video</span> (MP4 upload) or YT link for YouTube / Vimeo.
        </p>
      </div>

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

      <AdminResultMeta shown={posts.length} total={total} q={q} filter={status} clearHref="/admin/blogs" />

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
          const hasVideo = contentHasVideo(post.content);
          const hasPhoto = contentHasPhoto(post.content);
          return (
            <AdminListCard key={post.id} className="!p-0 overflow-hidden sm:!p-0">
              <div className="flex flex-row gap-0">
                <Link
                  href={`/admin/blogs/${post.id}/edit`}
                  className="relative block min-h-[7rem] w-24 shrink-0 self-stretch overflow-hidden bg-neutral-100 sm:w-40"
                >
                  {post.featuredImage ? (
                    <Image
                      src={post.featuredImage}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="160px"
                      unoptimized={isUploadedMedia(post.featuredImage)}
                    />
                  ) : (
                    <span className="grid h-full place-items-center text-xs font-medium text-neutral-400">
                      No cover
                    </span>
                  )}
                  {hasVideo ? (
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Video
                    </span>
                  ) : null}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-3 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:p-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 font-sans text-sm font-semibold leading-5 text-neutral-950 sm:truncate sm:text-base">{post.title}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <AdminBadge tone={blogBadgeTone(label)}>{label}</AdminBadge>
                      {post.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                      {hasVideo ? <AdminBadge tone="info">Has video</AdminBadge> : null}
                      {hasPhoto && !hasVideo ? <AdminBadge tone="neutral">Has photo</AdminBadge> : null}
                    </div>
                    {post.excerpt ? (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-neutral-600 max-sm:hidden">{post.excerpt}</p>
                    ) : null}
                    <p className="mt-1.5 truncate text-[11px] text-neutral-500 sm:mt-2 sm:text-xs">
                      {post.category.name} · Updated {formatDate(post.updatedAt)}
                    </p>
                    {post.publishAt && label === "Scheduled" ? (
                      <p className="mt-1 text-xs font-medium text-amber-800">Goes live {formatDate(post.publishAt)}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2">
                    {label === "Published" ? (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className={compactGhostButtonClass}
                      >
                        View
                      </Link>
                    ) : null}
                    <Link href={`/admin/blogs/${post.id}/edit`} className={compactGhostButtonClass}>
                      Edit
                    </Link>
                    <DeleteButton action={deleteBlog} id={post.id} />
                  </div>
                </div>
              </div>
            </AdminListCard>
          );
        })}
        {!posts.length ? <AdminEmpty>No posts match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={total}
        label="posts"
        hrefFor={(next) => withQuery("/admin/blogs", { q, status: status === "all" ? "" : status }, next)}
      />
    </>
  );
}
