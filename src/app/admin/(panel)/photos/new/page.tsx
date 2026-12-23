import type { Metadata } from "next";
import Link from "next/link";
import { PhotoUploadForm } from "@/components/admin/forms";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Upload photos" };

export default async function NewPhotosPage() {
  await requirePermission("catalog:write");
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminHeader
        title="Upload photos"
        description="Multi-select is supported. Images are stored as WebP for the public gallery."
      />
      {!categories.length ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Add a category first — every photo needs one.{" "}
          <Link href="/admin/categories/new" className="font-semibold underline">
            Create category
          </Link>
        </p>
      ) : null}
      <PhotoUploadForm categories={categories} />
    </>
  );
}
