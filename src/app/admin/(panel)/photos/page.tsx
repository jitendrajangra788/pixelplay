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
import { PhotoPublishToggle } from "@/components/admin/photo-publish-toggle";
import { AdminHeader } from "@/components/admin/shell";
import { Cover } from "@/components/site/cover";
import { deletePhoto } from "@/lib/actions/photos";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Photos" };

type FilterId = "all" | "published" | "draft" | "featured";

export default async function AdminPhotosPage({ searchParams }: SearchProps) {
  await requirePermission("catalog:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = (firstParam(params.status) || "all") as FilterId;
  const where: Prisma.PhotoWhereInput = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  if (status === "published") where.published = true;
  if (status === "draft") where.published = false;
  if (status === "featured") where.featured = true;

  const [totalAll, publishedCount, hiddenCount, featuredCount, total] = await Promise.all([
    prisma.photo.count(),
    prisma.photo.count({ where: { published: true } }),
    prisma.photo.count({ where: { published: false } }),
    prisma.photo.count({ where: { featured: true } }),
    prisma.photo.count({ where }),
  ]);

  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const photos = await prisma.photo.findMany({
    where,
    include: { category: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const attention =
    !q && status === "all"
      ? await prisma.photo.findMany({
          where: { published: false },
          select: { id: true, title: true },
          orderBy: { updatedAt: "desc" },
          take: 6,
        })
      : [];

  return (
    <>
      <AdminHeader
        title="Photos"
        description="Upload one image or a batch. Unpublished photos stay out of the gallery."
        action={
          <Link href="/admin/photos/new" className={buttonClass}>
            Upload photos
          </Link>
        }
      />

      <AdminStatGrid>
        <AdminStat label="Photos" value={totalAll} />
        <AdminStat label="Published" value={publishedCount} tone="ok" />
        <AdminStat label="Hidden" value={hiddenCount} tone={hiddenCount ? "warn" : "neutral"} />
        <AdminStat label="Featured" value={featuredCount} tone="accent" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/photos"
        q={q}
        placeholder="Search photos"
        hidden={{ status: status === "all" ? "" : status }}
      />

      <AdminFilterChips
        pathname="/admin/photos"
        active={status}
        q={q}
        items={[
          { id: "all", label: "All", count: totalAll },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Hidden", count: hiddenCount },
          { id: "featured", label: "Featured", count: featuredCount },
        ]}
      />

      <AdminResultMeta shown={photos.length} total={total} q={q} filter={status} clearHref="/admin/photos" />

      {attention.length ? (
        <AdminAttention description="Hidden photos are not visible in the public gallery.">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((photo) => (
              <li key={photo.id} className="rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5">
                <p className="truncate text-sm font-medium text-neutral-900">{photo.title}</p>
                <p className="mt-0.5 text-xs text-neutral-500">Hidden from gallery</p>
              </li>
            ))}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {photos.map((photo) => (
          <AdminListCard key={photo.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 gap-3">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-neutral-200 sm:h-[4.5rem] sm:w-28">
                  <Cover src={photo.imageUrl} alt="" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-neutral-950">{photo.title}</h3>
                    <AdminBadge tone={photo.published ? "ok" : "neutral"}>
                      {photo.published ? "Published" : "Hidden"}
                    </AdminBadge>
                    {photo.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                  </div>
                  {photo.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{photo.description}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-neutral-500">{photo.category.name}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link href={`/admin/photos/${photo.id}/edit`} className={compactGhostButtonClass}>
                  Edit
                </Link>
                <PhotoPublishToggle id={photo.id} published={photo.published} />
                <DeleteButton action={deletePhoto} id={photo.id} />
              </div>
            </div>
          </AdminListCard>
        ))}
        {!photos.length ? <AdminEmpty>No photos match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={total}
        label="photos"
        hrefFor={(next) => withQuery("/admin/photos", { q, status: status === "all" ? "" : status }, next)}
      />
    </>
  );
}