import type { Metadata } from "next";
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
import { deleteVideo } from "@/lib/actions/videos";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Videos" };

type FilterId = "all" | "published" | "draft" | "featured";

export default async function AdminVideosPage({ searchParams }: SearchProps) {
  await requirePermission("catalog:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = (firstParam(params.status) || "all") as FilterId;
  const where: Prisma.VideoWhereInput = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { focusKeyword: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  if (status === "published") where.published = true;
  if (status === "draft") where.published = false;
  if (status === "featured") where.featured = true;

  const [totalAll, publishedCount, draftCount, featuredCount, total] = await Promise.all([
    prisma.video.count(),
    prisma.video.count({ where: { published: true } }),
    prisma.video.count({ where: { published: false } }),
    prisma.video.count({ where: { featured: true } }),
    prisma.video.count({ where }),
  ]);

  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const videos = await prisma.video.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const attention =
    !q && status === "all"
      ? await prisma.video.findMany({
          where: { published: false },
          select: { id: true, title: true },
          orderBy: { updatedAt: "desc" },
          take: 6,
        })
      : [];

  return (
    <>
      <AdminHeader
        title="Videos"
        description="YouTube, Vimeo, or a direct video file. Featured videos appear on the homepage."
        action={
          <Link href="/admin/videos/new" className={buttonClass}>
            New video
          </Link>
        }
      />

      <AdminStatGrid>
        <AdminStat label="Videos" value={totalAll} />
        <AdminStat label="Published" value={publishedCount} tone="ok" />
        <AdminStat label="Drafts" value={draftCount} tone={draftCount ? "warn" : "neutral"} />
        <AdminStat label="Featured" value={featuredCount} tone="accent" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/videos"
        q={q}
        placeholder="Search videos"
        hidden={{ status: status === "all" ? "" : status }}
      />

      <AdminFilterChips
        pathname="/admin/videos"
        active={status}
        q={q}
        items={[
          { id: "all", label: "All", count: totalAll },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Drafts", count: draftCount },
          { id: "featured", label: "Featured", count: featuredCount },
        ]}
      />

      <AdminResultMeta shown={videos.length} total={total} q={q} filter={status} clearHref="/admin/videos" />

      {attention.length ? (
        <AdminAttention description="Draft videos are not shown on the public site.">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((video) => (
              <li key={video.id} className="rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5">
                <p className="truncate text-sm font-medium text-neutral-900">{video.title}</p>
                <p className="mt-0.5 text-xs text-neutral-500">Draft</p>
              </li>
            ))}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {videos.map((video) => (
          <AdminListCard key={video.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-semibold text-neutral-950">{video.title}</h3>
                  <AdminBadge tone={video.published ? "ok" : "neutral"}>
                    {video.published ? "Published" : "Draft"}
                  </AdminBadge>
                  {video.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                </div>
                <p className="mt-1 text-xs text-neutral-500">{video.category.name}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link href={`/admin/videos/${video.id}/edit`} className={compactGhostButtonClass}>
                  Edit
                </Link>
                <DeleteButton action={deleteVideo} id={video.id} />
              </div>
            </div>
          </AdminListCard>
        ))}
        {!videos.length ? <AdminEmpty>No videos match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={total}
        label="videos"
        hrefFor={(next) => withQuery("/admin/videos", { q, status: status === "all" ? "" : status }, next)}
      />
    </>
  );
}