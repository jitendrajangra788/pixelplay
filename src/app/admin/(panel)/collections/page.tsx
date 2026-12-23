import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import {
  AdminBadge,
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
import { deleteCollection } from "@/lib/actions/collections";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Collections" };

type FilterId = "all" | "active" | "inactive";

function parseFilter(raw: string): FilterId {
  const allowed: FilterId[] = ["all", "active", "inactive"];
  return (allowed.includes(raw as FilterId) ? raw : "all") as FilterId;
}

export default async function AdminCollectionsPage({ searchParams }: SearchProps) {
  await requirePermission("catalog:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const collections = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { puzzles: true } } },
  });

  const active = collections.filter((c) => c.active);
  const inactive = collections.filter((c) => !c.active);
  const puzzleSlots = collections.reduce((sum, c) => sum + c._count.puzzles, 0);

  const filtered = collections.filter((collection) => {
    if (filter === "active" && !collection.active) return false;
    if (filter === "inactive" && collection.active) return false;
    if (q) {
      const hay = `${collection.name} ${collection.slug}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const pages = pageCount(filtered.length, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const paged = filtered.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);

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

      <AdminStatGrid cols={4}>
        <AdminStat label="Collections" value={collections.length} />
        <AdminStat label="Active" value={active.length} tone="ok" />
        <AdminStat label="Inactive" value={inactive.length} tone={inactive.length ? "warn" : "neutral"} />
        <AdminStat label="Puzzle links" value={puzzleSlots} hint="Across all groups" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/collections"
        q={q}
        placeholder="Search name or slug…"
        hidden={{ status: filter === "all" ? "" : filter }}
      />

      <AdminFilterChips
        pathname="/admin/collections"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All", count: collections.length },
          { id: "active", label: "Active", count: active.length },
          { id: "inactive", label: "Inactive", count: inactive.length },
        ]}
      />

      <AdminResultMeta shown={paged.length} total={filtered.length} q={q} filter={filter} clearHref="/admin/collections" />

      <div className="space-y-3">
        {paged.map((collection) => (
          <AdminListCard key={collection.id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-neutral-950">{collection.name}</h3>
                  <AdminBadge tone={collection.active ? "ok" : "neutral"}>{collection.active ? "Active" : "Inactive"}</AdminBadge>
                  {collection.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                </div>
                <p className="mt-1 text-xs text-neutral-500">/{collection.slug}</p>
                <p className="mt-2 text-sm text-neutral-600">
                  <span className="font-medium tabular-nums">{collection._count.puzzles}</span>
                  <span className="text-neutral-500"> puzzles · sort {collection.sortOrder}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link href={`/admin/collections/${collection.id}/edit`} className={compactGhostButtonClass}>
                  Edit
                </Link>
                <DeleteButton action={deleteCollection} id={collection.id} />
              </div>
            </div>
          </AdminListCard>
        ))}
        {!paged.length ? (
          <AdminEmpty>{collections.length ? "No collections match these filters." : "No collections yet."}</AdminEmpty>
        ) : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={filtered.length}
        label="collections"
        hrefFor={(next) => withQuery("/admin/collections", { q, status: filter === "all" ? "" : filter }, next)}
      />
    </>
  );
}