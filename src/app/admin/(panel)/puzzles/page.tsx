import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { AdminHeader } from "@/components/admin/shell";
import { deletePuzzle } from "@/lib/actions/puzzles";
import { stockLabel } from "@/lib/inventory";
import { buttonClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Products" };

export default async function AdminPuzzlesPage() {
  const puzzles = await prisma.puzzle.findMany({
    include: { category: true, solution: { select: { published: true } }, _count: { select: { downloads: true, variants: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <AdminHeader title="Products" description="Published products show on the public catalog. Solutions stay hidden until you publish them." />
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/puzzles/new" className={buttonClass}>Add product</Link>
        <Link href="/admin/inventory" className="text-sm text-accent-soft">Manage inventory</Link>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {puzzles.map((puzzle) => (
              <tr key={puzzle.id} className="border-b border-white/10">
                <td className="px-4 py-3">
                  <p className="text-white">{puzzle.name}</p>
                  <p className="mt-1 text-xs text-muted">{puzzle.category.name}{puzzle._count.variants ? ` · ${puzzle._count.variants} variants` : ""}</p>
                </td>
                <td className="px-4 py-3 text-muted">{puzzle.sku || "—"}</td>
                <td className="px-4 py-3 text-muted">{formatMoney(puzzle.priceCents)}</td>
                <td className="px-4 py-3 text-muted">{stockLabel(puzzle)}</td>
                <td className="px-4 py-3 text-muted">{puzzle.published ? "Published" : "Draft"}{puzzle.solution?.published ? " · Solution" : ""}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/puzzles/${puzzle.id}/edit`} className="text-accent-soft">Edit</Link>
                  <div className="mt-2">
                    <DeleteButton action={deletePuzzle} id={puzzle.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {puzzles.length ? null : <p className="px-4 py-8 text-sm text-muted">No products yet.</p>}
      </div>
    </>
  );
}
