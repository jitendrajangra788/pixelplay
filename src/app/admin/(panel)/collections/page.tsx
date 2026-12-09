import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { StatusPill } from "@/components/admin/search";
import { AdminHeader } from "@/components/admin/shell";
import { deleteCollection } from "@/lib/actions/collections";
import { prisma } from "@/lib/db";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Collections" };

export default async function AdminCollectionsPage() {
  const collections = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { puzzles: true } } },
  });

  return (
    <>
      <AdminHeader
        title="Collections"
        description="Manual merchandising groups like Best Sellers, New Arrivals, and Gift Collection."
        action={
          <Link href="/admin/collections/new" className={buttonClass}>
            Add collection
          </Link>
        }
      />
      <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Puzzles</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {collections.map((collection) => (
              <tr key={collection.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-neutral-950">{collection.name}</p>
                  <p className="text-xs text-neutral-500">/{collection.slug}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{collection._count.puzzles}</td>
                <td className="px-4 py-3">
                  <StatusPill on={collection.active} onLabel="Active" offLabel="Inactive" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/collections/${collection.id}/edit`} className="text-sm font-medium text-[#9a7b1f] hover:underline">
                      Edit
                    </Link>
                    <DeleteButton action={deleteCollection} id={collection.id} />
                  </div>
                </td>
              </tr>
            ))}
            {!collections.length ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-neutral-500">
                  No collections yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
