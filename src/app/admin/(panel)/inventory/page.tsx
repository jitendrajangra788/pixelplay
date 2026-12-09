import type { Metadata } from "next";
import Link from "next/link";
import { InventoryRow } from "@/components/admin/inventory-row";
import { AdminHeader } from "@/components/admin/shell";
import { isLowStock, stockLabel } from "@/lib/inventory";
import { buttonClass } from "@/lib/styles";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Inventory" };

export default async function AdminInventoryPage() {
  const puzzles = await prisma.puzzle.findMany({
    select: {
      id: true,
      name: true,
      sku: true,
      trackInventory: true,
      stockQty: true,
      lowStockAt: true,
      allowBackorder: true,
      published: true,
    },
    orderBy: [{ trackInventory: "desc" }, { stockQty: "asc" }, { name: "asc" }],
  });

  const tracked = puzzles.filter((puzzle) => puzzle.trackInventory);
  const low = tracked.filter((puzzle) => isLowStock(puzzle));
  const out = tracked.filter((puzzle) => puzzle.stockQty <= 0 && !puzzle.allowBackorder);

  return (
    <>
      <AdminHeader
        title="Inventory"
        description={`${tracked.length} tracked · ${low.length} low · ${out.length} out of stock`}
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/puzzles/new" className={buttonClass}>Add product</Link>
        <Link href="/admin/puzzles" className="text-sm text-accent-soft">Back to products</Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Tracked SKUs", value: tracked.length },
          { label: "Low stock", value: low.length },
          { label: "Out of stock", value: out.length },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3" colSpan={3}>Adjust stock</th>
            </tr>
          </thead>
          <tbody>
            {puzzles.map((puzzle) => (
              <InventoryRow key={puzzle.id} puzzle={puzzle} />
            ))}
          </tbody>
        </table>
        {puzzles.length ? null : <p className="px-4 py-8 text-sm text-muted">No products yet.</p>}
      </div>

      {low.length ? (
        <section className="mt-8">
          <h2 className="font-display text-xl text-white">Needs attention</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {low.map((puzzle) => (
              <li key={puzzle.id}>
                <Link href={`/admin/puzzles/${puzzle.id}/edit`} className="text-accent-soft">{puzzle.name}</Link>
                {" · "}
                {stockLabel(puzzle)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
