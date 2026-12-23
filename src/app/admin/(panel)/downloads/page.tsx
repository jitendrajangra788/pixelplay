import type { Metadata } from "next";
import {
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminPagination,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, formatDate, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Downloads" };

type FilterId = "all" | "email";

function parseFilter(raw: string): FilterId {
  return raw === "email" ? "email" : "all";
}

export default async function DownloadsPage({ searchParams }: SearchProps) {
  await requirePermission("customers:manage");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const searchWhere = q
    ? {
        OR: [
          { puzzle: { name: { contains: q, mode: "insensitive" as const } } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const emailWhere = { NOT: { email: "" } };

  const listWhere = {
    ...searchWhere,
    ...(filter === "email" ? emailWhere : {}),
  };

  const [totalCount, listTotal, emailCount, allListCount, totals] = await Promise.all([
    prisma.download.count(),
    prisma.download.count({ where: listWhere }),
    prisma.download.count({ where: { ...searchWhere, ...emailWhere } }),
    prisma.download.count({ where: searchWhere }),
    prisma.download.groupBy({ by: ["puzzleId"], _count: { _all: true }, orderBy: { _count: { puzzleId: "desc" } }, take: 8 }),
  ]);

  const pages = pageCount(listTotal, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const downloads = await prisma.download.findMany({
    where: listWhere,
    include: { puzzle: true },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const puzzles = await prisma.puzzle.findMany({
    where: { id: { in: totals.map((item) => item.puzzleId) } },
    select: { id: true, name: true },
  });
  const names = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle.name]));

  const uniquePuzzles = totals.length;

  return (
    <>
      <AdminHeader title="Downloads" description="Solution PDF unlocks (email gate on)." />

      <AdminStatGrid cols={4}>
        <AdminStat label="All-time" value={totalCount} />
        <AdminStat label="Matching filters" value={listTotal} />
        <AdminStat label="With email" value={emailCount} tone="ok" />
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
          { id: "all", label: "All", count: allListCount },
          { id: "email", label: "With email", count: emailCount },
        ]}
      />

      <AdminResultMeta shown={downloads.length} total={listTotal} q={q} filter={filter} clearHref="/admin/downloads" />

      <div className="space-y-3">
        {downloads.map((item) => (
          <AdminListCard key={item.id}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-neutral-950">{item.puzzle.name}</span>
              <span className="text-muted">
                {item.email || "No email"} · {formatDate(item.createdAt)}
              </span>
            </div>
          </AdminListCard>
        ))}
        {!downloads.length ? <AdminEmpty>No downloads match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={listTotal}
        label="downloads"
        hrefFor={(next) => withQuery("/admin/downloads", { q, status: filter === "email" ? "email" : "" }, next)}
      />
    </>
  );
}