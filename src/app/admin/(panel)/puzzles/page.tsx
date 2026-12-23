import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import {
  AdminAttention,
  AdminBadge,
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminResultMeta,
  AdminPagination,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { deletePuzzle } from "@/lib/actions/puzzles";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { isLowStock, stockLabel, stockStatus } from "@/lib/inventory";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass, ghostButtonClass } from "@/lib/styles";
import { firstParam, formatMoney, isUploadedMedia, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Products" };

type FilterId = "all" | "published" | "draft" | "featured" | "low" | "untracked";

function parseFilter(raw: string): FilterId {
  const allowed: FilterId[] = ["all", "published", "draft", "featured", "low", "untracked"];
  return (allowed.includes(raw as FilterId) ? raw : "all") as FilterId;
}

export default async function AdminPuzzlesPage({ searchParams }: SearchProps) {
  await requirePermission("catalog:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const puzzles = await prisma.puzzle.findMany({
    include: {
      category: true,
      solution: { select: { published: true } },
      images: { select: { imageUrl: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      _count: { select: { downloads: true, variants: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const published = puzzles.filter((p) => p.published);
  const drafts = puzzles.filter((p) => !p.published);
  const featured = puzzles.filter((p) => p.featured);
  const low = puzzles.filter((p) => isLowStock(p));
  const untracked = puzzles.filter((p) => !p.trackInventory);

  const filtered = puzzles.filter((puzzle) => {
    if (filter === "published" && !puzzle.published) return false;
    if (filter === "draft" && puzzle.published) return false;
    if (filter === "featured" && !puzzle.featured) return false;
    if (filter === "low" && !isLowStock(puzzle)) return false;
    if (filter === "untracked" && puzzle.trackInventory) return false;
    if (q) {
      const hay = `${puzzle.name} ${puzzle.sku} ${puzzle.category.name}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const attention = puzzles.filter((p) => !p.published || isLowStock(p) || stockStatus(p) === "out").slice(0, 6);

  const pages = pageCount(filtered.length, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const paged = filtered.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);

  return (
    <>
      <AdminHeader
        title="Products"
        description="Published products show on the public catalog. Solutions stay hidden until you publish them."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href="/admin/inventory" className={ghostButtonClass}>
              Inventory
            </Link>
            <Link href="/admin/puzzles/new" className={buttonClass}>
              Add product
            </Link>
          </div>
        }
      />

      <AdminStatGrid cols={5}>
        <AdminStat label="Products" value={puzzles.length} />
        <AdminStat label="Published" value={published.length} tone="ok" />
        <AdminStat label="Drafts" value={drafts.length} tone={drafts.length ? "warn" : "neutral"} />
        <AdminStat label="Featured" value={featured.length} tone="accent" />
        <AdminStat label="Low stock" value={low.length} tone={low.length ? "danger" : "neutral"} className="col-span-2 sm:col-span-1" />
      </AdminStatGrid>

      <AdminSearchBar action="/admin/puzzles" q={q} placeholder="Search name, SKU, category…" hidden={{ status: filter === "all" ? "" : filter }} />

      <AdminFilterChips
        pathname="/admin/puzzles"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All", count: puzzles.length },
          { id: "published", label: "Published", count: published.length },
          { id: "draft", label: "Drafts", count: drafts.length },
          { id: "featured", label: "Featured", count: featured.length },
          { id: "low", label: "Low stock", count: low.length },
          { id: "untracked", label: "Untracked", count: untracked.length },
        ]}
      />

      <AdminResultMeta shown={paged.length} total={filtered.length} q={q} filter={filter} clearHref="/admin/puzzles" />

      {attention.length && filter === "all" && !q ? (
        <AdminAttention
          description="Drafts, low stock, or out-of-stock items that may need a quick pass."
          action={
            <Link href={withQuery("/admin/inventory", { status: "low" })} className="text-xs font-semibold text-[#8f7320] hover:underline">
              Open inventory
            </Link>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((puzzle) => (
              <li key={puzzle.id} className="rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5">
                <p className="truncate text-sm font-medium text-neutral-900">{puzzle.name}</p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {!puzzle.published ? "Draft" : stockLabel(puzzle)}
                </p>
              </li>
            ))}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {paged.map((puzzle) => {
          const status = stockStatus(puzzle);
          return (
            <AdminListCard key={puzzle.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-1 gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 sm:h-20 sm:w-20">
                    {puzzle.images[0]?.imageUrl ? (
                      <Image
                        src={puzzle.images[0].imageUrl}
                        alt={puzzle.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                        unoptimized={isUploadedMedia(puzzle.images[0].imageUrl)}
                      />
                    ) : (
                      <div className="grid h-full place-items-center text-[10px] font-medium uppercase tracking-wide text-neutral-400">No image</div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold text-neutral-950">{puzzle.name}</h3>
                      <AdminBadge tone={puzzle.published ? "ok" : "neutral"}>{puzzle.published ? "Published" : "Draft"}</AdminBadge>
                      {puzzle.featured ? <AdminBadge tone="accent">Featured</AdminBadge> : null}
                      {puzzle.solution?.published ? <AdminBadge tone="info">Solution</AdminBadge> : null}
                      {status === "low" || status === "out" ? (
                        <AdminBadge tone="danger">{status === "out" ? "Out" : "Low stock"}</AdminBadge>
                      ) : null}
      </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {puzzle.category.name}
                      {puzzle.sku ? ` · ${puzzle.sku}` : " · No SKU"}
                      {puzzle._count.variants ? ` · ${puzzle._count.variants} variants` : ""}
                      {puzzle._count.downloads ? ` · ${puzzle._count.downloads} downloads` : ""}
                    </p>
                    <p className="mt-2 text-sm font-medium tabular-nums text-neutral-800">
                      {formatMoney(puzzle.priceCents)}
                      <span className="ml-2 font-normal text-neutral-500">· {stockLabel(puzzle)}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Link href={`/admin/puzzles/${puzzle.id}/edit`} className={compactGhostButtonClass}>
                    Edit
                  </Link>
                  <Link href="/admin/inventory" className={compactGhostButtonClass}>
                    Stock
                  </Link>
                  <DeleteButton action={deletePuzzle} id={puzzle.id} />
                </div>
              </div>
            </AdminListCard>
          );
        })}
        {!paged.length ? <AdminEmpty>No products match these filters.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={filtered.length}
        label="products"
        hrefFor={(next) => withQuery("/admin/puzzles", { q, status: filter === "all" ? "" : filter }, next)}
      />
    </>
  );
}
