import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Downloads" };

export default async function DownloadsPage() {
  const [downloads, totals] = await Promise.all([
    prisma.download.findMany({ include: { puzzle: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.download.groupBy({ by: ["puzzleId"], _count: { _all: true }, orderBy: { _count: { puzzleId: "desc" } }, take: 8 }),
  ]);
  const puzzles = await prisma.puzzle.findMany({
    where: { id: { in: totals.map((item) => item.puzzleId) } },
    select: { id: true, name: true },
  });
  const names = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle.name]));

  return (
    <>
      <AdminHeader title="Downloads" description="Each PDF download is counted after the email gate, when that gate is on." />
      <div className="grid gap-3 sm:grid-cols-2">
        {totals.map((item) => (
          <div key={item.puzzleId} className="rounded-2xl border border-white/10 bg-navy-900 p-4">
            <p className="text-sm text-white">{names.get(item.puzzleId) ?? "Puzzle"}</p>
            <p className="mt-1 font-display text-3xl text-white">{item._count._all}</p>
          </div>
        ))}
      </div>
      <ul className="mt-6 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {downloads.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="text-white">{item.puzzle.name}</span>
            <span className="text-muted">{item.email || "No email"} · {formatDate(item.createdAt)}</span>
          </li>
        ))}
      </ul>
      {downloads.length ? null : <p className="mt-4 text-sm text-muted">No downloads yet.</p>}
    </>
  );
}
