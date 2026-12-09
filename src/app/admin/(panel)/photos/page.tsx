import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { PhotoPublishToggle } from "@/components/admin/photo-publish-toggle";
import { AdminSearch, StatusPill } from "@/components/admin/search";
import { AdminHeader } from "@/components/admin/shell";
import { Pagination } from "@/components/site/pagination";
import { Cover } from "@/components/site/cover";
import { deletePhoto } from "@/lib/actions/photos";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Photos" };

export default async function AdminPhotosPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status) || "all";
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

  const total = await prisma.photo.count({ where });
  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const photos = await prisma.photo.findMany({
    where,
    include: { category: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const filters = [
    { id: "all", label: "All" },
    { id: "published", label: "Published" },
    { id: "draft", label: "Hidden" },
    { id: "featured", label: "Featured" },
  ];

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
      <AdminSearch placeholder="Search photos" query={q} hidden={{ status: status === "all" ? "" : status }} />
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.id}
            href={withQuery("/admin/photos", { q, status: filter.id === "all" ? "" : filter.id })}
            className={`rounded-full border px-3 py-1.5 text-xs ${
              status === filter.id ? "border-white bg-white text-neutral-950" : "border-white/15 text-muted hover:border-white/40"
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Photo</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {photos.map((photo) => (
              <tr key={photo.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-20 overflow-hidden rounded-lg">
                      <Cover src={photo.imageUrl} alt="" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{photo.title}</p>
                      <p className="line-clamp-1 max-w-sm text-xs text-muted">{photo.description}</p>
                      {photo.featured ? <p className="mt-1 text-xs text-accent-soft">Featured</p> : null}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted">{photo.category.name}</td>
                <td className="px-4 py-3">
                  <StatusPill on={photo.published} onLabel="Published" offLabel="Hidden" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/admin/photos/${photo.id}/edit`} className="text-accent-soft hover:text-white">
                      Edit
                    </Link>
                    <PhotoPublishToggle id={photo.id} published={photo.published} />
                    <DeleteButton action={deletePhoto} id={photo.id} />
                  </div>
                </td>
              </tr>
            ))}
            {!photos.length ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted">
                  No photos match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/admin/photos", { q, status: status === "all" ? "" : status }, next)} />
    </>
  );
}
