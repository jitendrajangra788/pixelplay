import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Eye } from "lucide-react";
import { BlogForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { isBlogLive } from "@/lib/content-visibility";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { ghostButtonClass } from "@/lib/styles";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditBlogPage({ params }: IdProps) {
  await requirePermission("content:write");
  const { id } = await params;
  const [blog, categories] = await Promise.all([
    prisma.blog.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!blog) notFound();
  const live = isBlogLive(blog);
  return (
    <>
      <AdminHeader
        title="Edit post"
        description={blog.title}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {live ? (
              <Link href={`/blog/${blog.slug}`} target="_blank" className={`${ghostButtonClass} gap-1.5`}>
                <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                View live
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </Link>
            ) : (
              <span className="self-center text-xs text-[#9a9080]">
                {blog.published ? "Scheduled — not live yet" : "Draft — not published"}
              </span>
            )}
          </div>
        }
      />
      {!categories.length ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No categories yet.{" "}
          <Link href="/admin/categories/new" className="font-semibold underline">
            Add a category
          </Link>{" "}
          before publishing.
        </p>
      ) : null}
      <BlogForm categories={categories} blog={blog} />
    </>
  );
}
