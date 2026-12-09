import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { AdminSearch, StatusPill } from "@/components/admin/search";
import { AdminHeader } from "@/components/admin/shell";
import { Pagination } from "@/components/site/pagination";
import { deleteVideo } from "@/lib/actions/videos";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Videos" };

export default async function AdminVideosPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status) || "all";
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

  const total = await prisma.video.count({ where });
  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const videos = await prisma.video.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const filters = [
    { id: "all", label: "All" },
    { id: "published", label: "Published" },
    { id: "draft", label: "Drafts" },
    { id: "featured", label: "Featured" },
  ];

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
      <AdminSearch placeholder="Search videos" query={q} hidden={{ status: status === "all" ? "" : status }} />
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.id}
            href={withQuery("/admin/videos", { q, status: filter.id === "all" ? "" : filter.id })}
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
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {videos.map((video) => (
              <tr key={video.id}>
                <td className="px-4 py-3">
                  <p className="text-white">{video.title}</p>
                  {video.featured ? <p className="mt-1 text-xs text-accent-soft">Featured</p> : null}
                </td>
                <td className="px-4 py-3 text-muted">{video.category.name}</td>
                <td className="px-4 py-3">
                  <StatusPill on={video.published} onLabel="Published" offLabel="Draft" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/videos/${video.id}/edit`} className="text-accent-soft hover:text-white">
                      Edit
                    </Link>
                    <DeleteButton action={deleteVideo} id={video.id} />
                  </div>
                </td>
              </tr>
            ))}
            {!videos.length ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted">
                  No videos match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/admin/videos", { q, status: status === "all" ? "" : status }, next)} />
    </>
  );
}
