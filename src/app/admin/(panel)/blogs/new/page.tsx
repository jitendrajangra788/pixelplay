import type { Metadata } from "next";
import Link from "next/link";
import { BlogForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "New post" };

export default async function NewBlogPage() {
  await requirePermission("content:write");
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminHeader
        title="New post"
        description="Write the story, insert photos & videos in the body, then Publish = live on /blog."
      />
      {!categories.length ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Add a category first — every post needs one.{" "}
          <Link href="/admin/categories/new" className="font-semibold underline">
            Create category
          </Link>
        </p>
      ) : null}
      <BlogForm categories={categories} />
    </>
  );
}
