import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { AdminHeader } from "@/components/admin/shell";
import { deletePuzzle } from "@/lib/actions/puzzles";
import { buttonClass } from "@/lib/styles";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Puzzles" };

export default async function AdminPuzzlesPage() {
  const puzzles = await prisma.puzzle.findMany({
    include: { category: true, solution: { select: { published: true } }, _count: { select: { downloads: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <AdminHeader title="Puzzles" description="Published puzzles show on the public catalog. Solutions stay hidden until you publish them." />
      <Link href="/admin/puzzles/new" className={buttonClass}>Add puzzle</Link>
      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Downloads</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {puzzles.map((puzzle) => (
              <tr key={puzzle.id} className="border-b border-white/10">
                <td className="px-4 py-3 text-white">{puzzle.name}</td>
                <td className="px-4 py-3 text-muted">{puzzle.category.name}</td>
                <td className="px-4 py-3 text-muted">{puzzle.published ? "Published" : "Draft"}{puzzle.solution?.published ? " · Solution" : ""}</td>
                <td className="px-4 py-3 text-muted">{puzzle._count.downloads}</td>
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
        {puzzles.length ? null : <p className="px-4 py-8 text-sm text-muted">No puzzles yet.</p>}
      </div>
    </>
  );
}
