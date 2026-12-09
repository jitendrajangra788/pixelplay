import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { AdminSearch, StatusPill } from "@/components/admin/search";
import { AdminHeader } from "@/components/admin/shell";
import { Pagination } from "@/components/site/pagination";
import { deleteBlog } from "@/lib/actions/blogs";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { blogStatusLabel } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass } from "@/lib/styles";
import { firstParam, formatDate, pageCount, parsePage, withQuery } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Blog" };

export default async function AdminBlogsPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status) || "all";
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

  const total = await prisma.blog.count({ where });
  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const posts = await prisma.blog.findMany({
    where,
    include: { category: true },
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const filters = [
    { id: "all", label: "All" },
    { id: "published", label: "Live" },
    { id: "scheduled", label: "Scheduled" },
    { id: "draft", label: "Drafts" },
    { id: "featured", label: "Featured" },
  ];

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
      <AdminSearch placeholder="Search posts" query={q} hidden={{ status: status === "all" ? "" : status }} />
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.id}
            href={withQuery("/admin/blogs", { q, status: filter.id === "all" ? "" : filter.id })}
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
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {posts.map((post) => {
              const label = blogStatusLabel(post, now);
              return (
                <tr key={post.id}>
                  <td className="px-4 py-3">
                    <p className="text-white">{post.title}</p>
                    {post.featured ? <p className="mt-1 text-xs text-accent-soft">Featured</p> : null}
                  </td>
                  <td className="px-4 py-3 text-muted">{post.category.name}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(post.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <StatusPill on={label === "Published"} onLabel={label} offLabel={label} />
                    {post.publishAt && label === "Scheduled" ? (
                      <p className="mt-1 text-xs text-muted">{formatDate(post.publishAt)}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/blogs/${post.id}/edit`} className="text-accent-soft hover:text-white">
                        Edit
                      </Link>
                      <DeleteButton action={deleteBlog} id={post.id} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {!posts.length ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-muted">
                  No posts match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/admin/blogs", { q, status: status === "all" ? "" : status }, next)} />
    </>
  );
}
