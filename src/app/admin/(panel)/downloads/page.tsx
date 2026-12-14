import type { Metadata } from "next";
import {
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Downloads" };

type FilterId = "all" | "email";

function parseFilter(raw: string): FilterId {
  return raw === "email" ? "email" : "all";
}

export default async function DownloadsPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const [downloads, totals, totalCount] = await Promise.all([
    prisma.download.findMany({ include: { puzzle: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.download.groupBy({ by: ["puzzleId"], _count: { _all: true }, orderBy: { _count: { puzzleId: "desc" } }, take: 8 }),
    prisma.download.count(),
  ]);
  const puzzles = await prisma.puzzle.findMany({
    where: { id: { in: totals.map((item) => item.puzzleId) } },
    select: { id: true, name: true },
  });
  const names = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle.name]));

  const withEmail = downloads.filter((item) => item.email.trim().length > 0);
  const uniquePuzzles = totals.length;

  const filtered = downloads.filter((item) => {
    if (filter === "email" && !item.email.trim()) return false;
    if (q) {
      const hay = `${item.puzzle.name} ${item.email}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <>
      <AdminHeader title="Downloads" description="Each PDF download is counted after the email gate, when that gate is on." />

      <AdminStatGrid cols={4}>
        <AdminStat label="All-time" value={totalCount} />
        <AdminStat label="Recent (100)" value={downloads.length} hint="Latest events loaded" />
        <AdminStat label="With email" value={withEmail.length} tone="ok" />
        <AdminStat label="Top puzzles" value={uniquePuzzles} />
      </AdminStatGrid>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {totals.map((item) => (
          <AdminStat
            key={item.puzzleId}
            label={names.get(item.puzzleId) ?? "Puzzle"}
            value={item._count._all}
            hint="All-time downloads"
          />
        ))}
      </div>

      <AdminSearchBar
        action="/admin/downloads"
        q={q}
        placeholder="Search puzzle or email…"
        hidden={{ status: filter === "email" ? "email" : "" }}
      />

      <AdminFilterChips
        pathname="/admin/downloads"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All recent", count: downloads.length },
          { id: "email", label: "With email", count: withEmail.length },
        ]}
      />

      <AdminResultMeta shown={filtered.length} total={downloads.length} q={q} filter={filter} clearHref="/admin/downloads" />

      <div className="space-y-3">
        {filtered.map((item) => (
          <AdminListCard key={item.id}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-neutral-950">{item.puzzle.name}</span>
              <span className="text-muted">
                {item.email || "No email"} · {formatDate(item.createdAt)}
              </span>
            </div>
          </AdminListCard>
        ))}
        {!filtered.length ? <AdminEmpty>No downloads match these filters.</AdminEmpty> : null}
      </div>
    </>
  );
}