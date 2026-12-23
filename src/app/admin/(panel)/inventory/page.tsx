import type { Metadata } from "next";
import Link from "next/link";
import { InventoryRow } from "@/components/admin/inventory-row";
import {
  AdminAttention,
  AdminEmpty,
  AdminPagination,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { isLowStock, stockStatus } from "@/lib/inventory";
import type { SearchProps } from "@/lib/page-types";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  buttonClass,
  ghostButtonClass,
} from "@/lib/styles";
import { cn, firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Inventory" };

type FilterId = "all" | "tracked" | "low" | "out" | "backorder" | "untracked" | "draft";

function parseFilter(raw: string): FilterId {
  const allowed: FilterId[] = ["all", "tracked", "low", "out", "backorder", "untracked", "draft"];
  return (allowed.includes(raw as FilterId) ? raw : "all") as FilterId;
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export default async function AdminInventoryPage({ searchParams }: SearchProps) {
  await requirePermission("inventory:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const salesSince = daysAgo(30);
  const [puzzles, sold] = await Promise.all([
    prisma.puzzle.findMany({
    select: {
      id: true,
      name: true,
      sku: true,
      priceCents: true,
      trackInventory: true,
      stockQty: true,
      lowStockAt: true,
      allowBackorder: true,
      published: true,
      category: { select: { name: true } },
      images: { select: { imageUrl: true }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
    orderBy: [{ trackInventory: "desc" }, { stockQty: "asc" }, { name: "asc" }],
    }),
    prisma.shopOrderItem.groupBy({
      by: ["puzzleId"],
      where: {
        puzzleId: { not: null },
        order: { status: { in: ["paid", "packing", "shipped", "delivered"] }, createdAt: { gte: salesSince } },
      },
      _sum: { quantity: true },
    }),
  ]);
  const soldMap = new Map(sold.map((row) => [row.puzzleId, row._sum.quantity ?? 0]));

  const rows = puzzles.map((puzzle) => ({
    id: puzzle.id,
    name: puzzle.name,
    sku: puzzle.sku,
    priceCents: puzzle.priceCents,
    soldLast30: soldMap.get(puzzle.id) ?? 0,
    trackInventory: puzzle.trackInventory,
    stockQty: puzzle.stockQty,
    lowStockAt: puzzle.lowStockAt,
    allowBackorder: puzzle.allowBackorder,
    published: puzzle.published,
    categoryName: puzzle.category.name,
    imageUrl: puzzle.images[0]?.imageUrl ?? null,
    status: stockStatus(puzzle),
  }));

  const tracked = rows.filter((row) => row.trackInventory);
  const low = tracked.filter((row) => isLowStock(row));
  const out = tracked.filter((row) => row.status === "out");
  const backorder = tracked.filter((row) => row.status === "backorder");
  const untracked = rows.filter((row) => !row.trackInventory);
  const draft = rows.filter((row) => !row.published);
  const units = tracked.reduce((sum, row) => sum + Math.max(0, row.stockQty), 0);

  const filtered = rows.filter((row) => {
    if (filter === "tracked" && !row.trackInventory) return false;
    if (filter === "low" && row.status !== "low") return false;
    if (filter === "out" && row.status !== "out") return false;
    if (filter === "backorder" && row.status !== "backorder") return false;
    if (filter === "untracked" && row.trackInventory) return false;
    if (filter === "draft" && row.published) return false;
    if (q) {
      const hay = `${row.name} ${row.sku} ${row.categoryName}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const attention = rows
    .filter((row) => row.status === "out" || row.status === "low" || row.status === "backorder")
    .slice(0, 8);

  const pages = pageCount(filtered.length, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const paged = filtered.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);

  const filters: Array<{ id: FilterId; label: string; count: number }> = [
    { id: "all", label: "All", count: rows.length },
    { id: "tracked", label: "Tracked", count: tracked.length },
    { id: "low", label: "Low", count: low.length },
    { id: "out", label: "Out", count: out.length },
    { id: "backorder", label: "Backorder", count: backorder.length },
    { id: "untracked", label: "Untracked", count: untracked.length },
    { id: "draft", label: "Drafts", count: draft.length },
  ];

  return (
    <>
      <AdminHeader
        title="Inventory"
        description="Track stock, set low-stock alerts, and restock in place. Changes apply to checkout immediately."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href="/admin/puzzles" className={ghostButtonClass}>
              Products
            </Link>
            <Link href="/admin/puzzles/new" className={buttonClass}>
              Add product
            </Link>
          </div>
        }
      />

      <AdminStatGrid cols={5}>
        <AdminStat label="Products" value={rows.length} />
        <AdminStat label="Tracked" value={tracked.length} hint={`${units} units on hand`} />
        <AdminStat label="Low stock" value={low.length} tone={low.length ? "warn" : "ok"} />
        <AdminStat label="Out of stock" value={out.length} tone={out.length ? "danger" : "ok"} />
        <AdminStat label="Backorder" value={backorder.length} tone={backorder.length ? "warn" : "ok"} className="col-span-2 sm:col-span-1" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/inventory"
        q={q}
        placeholder="Search name, SKU, category…"
        hidden={{ status: filter !== "all" ? filter : undefined }}
      />

      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {filters.map((item) => (
          <Link
            key={item.id}
            href={withQuery("/admin/inventory", { q, status: item.id === "all" ? "" : item.id })}
            className={cn(filter === item.id ? adminFilterChipActiveClass : adminFilterChipClass)}
          >
            {item.label} · {item.count}
          </Link>
        ))}
      </div>

      <AdminResultMeta shown={paged.length} total={filtered.length} q={q} filter={filter} clearHref="/admin/inventory" />

      {attention.length && filter === "all" && !q ? (
        <AdminAttention
          description="Low, out of stock, or selling on backorder."
          action={
            <Link href={withQuery("/admin/inventory", { status: "low" })} className="text-xs font-semibold text-[#8f7320] hover:underline">
              View low stock
            </Link>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {attention.map((row) => (
              <li key={row.id}>
                <Link
                  href={`/admin/puzzles/${row.id}/edit`}
                  className="block rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5 transition hover:border-amber-300"
                >
                  <p className="truncate text-sm font-medium text-neutral-900">{row.name}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {row.status === "out" ? "Out of stock" : row.status === "backorder" ? "Backorder" : `Low · ${row.stockQty}`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {paged.map((puzzle) => (
          <InventoryRow key={puzzle.id} puzzle={puzzle} />
        ))}
        {!paged.length ? (
          <AdminEmpty>
            {rows.length === 0 ? (
              <>
                No products yet.{" "}
                <Link href="/admin/puzzles/new" className="font-semibold text-[#9a7b1f] hover:underline">
                  Add a product
                </Link>{" "}
                to start tracking stock.
              </>
            ) : (
              "No products match these filters."
            )}
          </AdminEmpty>
        ) : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={filtered.length}
        label="products"
        hrefFor={(next) => withQuery("/admin/inventory", { q, status: filter === "all" ? "" : filter }, next)}
      />
    </>
  );
}
