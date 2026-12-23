import type { Metadata } from "next";
import Link from "next/link";
import { VideoForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "New video" };

export default async function NewVideoPage() {
  await requirePermission("catalog:write");
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminHeader
        title="New video"
        description="Paste a YouTube, Vimeo, or .mp4 URL. Leave thumbnail empty to use the YouTube poster."
      />
      {!categories.length ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Add a category first — every video needs one.{" "}
          <Link href="/admin/categories/new" className="font-semibold underline">
            Create category
          </Link>
        </p>
      ) : null}
      <VideoForm categories={categories} />
    </>
  );
}
