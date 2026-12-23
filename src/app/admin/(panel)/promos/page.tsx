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
import { deletePromo } from "@/lib/actions/promos";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass } from "@/lib/styles";
import { firstParam, formatDate, formatMoney, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Promotions" };

type FilterId = "all" | "active" | "inactive" | "expired";

function parseFilter(raw: string): FilterId {
  const allowed: FilterId[] = ["all", "active", "inactive", "expired"];
  return (allowed.includes(raw as FilterId) ? raw : "all") as FilterId;
}

function typeLabel(type: string) {
  if (type === "fixed") return "Fixed amount";
  if (type === "free_shipping") return "Free shipping";
  return "Percent";
}

function valueLabel(promo: { type: string; percentOff: number; amountCents: number }) {
  if (promo.type === "percent") return `${promo.percentOff}%`;
  if (promo.type === "fixed") return formatMoney(promo.amountCents);
  return "Free ship";
}

function isExpired(promo: { endsAt: Date | null }, now: Date) {
  return Boolean(promo.endsAt && promo.endsAt < now);
}

function bucket(promo: { active: boolean; endsAt: Date | null }, now: Date): Exclude<FilterId, "all"> {
  if (isExpired(promo, now)) return "expired";
  if (!promo.active) return "inactive";
  return "active";
}

function badgeFor(promo: { active: boolean; startsAt: Date | null; endsAt: Date | null }, now: Date) {
  if (isExpired(promo, now)) return { label: "Expired", tone: "danger" as const };
  if (!promo.active) return { label: "Inactive", tone: "neutral" as const };
  if (promo.startsAt && promo.startsAt > now) return { label: "Scheduled", tone: "warn" as const };
  return { label: "Active", tone: "ok" as const };
}

export default async function AdminPromosPage({ searchParams }: SearchProps) {
  await requirePermission("promos:manage");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });
  const now = new Date();

  const active = promos.filter((p) => bucket(p, now) === "active");
  const inactive = promos.filter((p) => bucket(p, now) === "inactive");
  const expired = promos.filter((p) => bucket(p, now) === "expired");

  const filtered = promos.filter((promo) => {
    if (filter !== "all" && bucket(promo, now) !== filter) return false;
    if (q) {
      const hay = `${promo.code} ${promo.label}`.toLowerCase();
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
        title="Promotions"
        description="Discount codes for checkout — percent, fixed amount, or free shipping."
        action={
          <Link href="/admin/promos/new" className={buttonClass}>
            New promo
          </Link>
        }
      />

      <AdminStatGrid cols={5}>
        <AdminStat label="Promos" value={promos.length} />
        <AdminStat label="Active" value={active.length} tone="ok" />
        <AdminStat label="Inactive" value={inactive.length} tone={inactive.length ? "neutral" : "neutral"} />
        <AdminStat label="Expired" value={expired.length} tone={expired.length ? "warn" : "neutral"} />
        <AdminStat
          label="Total uses"
          value={promos.reduce((sum, p) => sum + p.usedCount, 0)}
          className="col-span-2 sm:col-span-1"
        />
      </AdminStatGrid>

      <AdminSearchBar action="/admin/promos" q={q} placeholder="Search code or label…" hidden={{ status: filter === "all" ? "" : filter }} />

      <AdminFilterChips
        pathname="/admin/promos"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All", count: promos.length },
          { id: "active", label: "Active", count: active.length },
          { id: "inactive", label: "Inactive", count: inactive.length },
          { id: "expired", label: "Expired", count: expired.length },
        ]}
      />

      <AdminResultMeta shown={paged.length} total={filtered.length} q={q} filter={filter} clearHref="/admin/promos" />

      <div className="space-y-3">
        {paged.map((promo) => {
          const badge = badgeFor(promo, now);
          return (
            <AdminListCard key={promo.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-neutral-950">{promo.code}</h3>
                    <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>
                    <AdminBadge tone="neutral">{typeLabel(promo.type)}</AdminBadge>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{promo.label || typeLabel(promo.type)}</p>
                  <p className="mt-2 text-sm text-neutral-700">
                    <span className="font-medium tabular-nums">{valueLabel(promo)}</span>
                    {promo.minSubtotalCents ? <span className="text-neutral-500"> · min {formatMoney(promo.minSubtotalCents)}</span> : null}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {promo.usedCount}
                    {promo.usageLimit != null ? ` / ${promo.usageLimit} uses` : " uses"}
                    {promo.oncePerEmail ? " · 1 per email" : ""}
                    {" · "}
                    {promo.startsAt || promo.endsAt
                      ? `${promo.startsAt ? formatDate(promo.startsAt) : "—"} → ${promo.endsAt ? formatDate(promo.endsAt) : "—"}`
                      : "Always on"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Link href={`/admin/promos/${promo.id}/edit`} className={compactGhostButtonClass}>
                    Edit
                  </Link>
                  <DeleteButton action={deletePromo} id={promo.id} />
                </div>
              </div>
            </AdminListCard>
          );
        })}
        {!paged.length ? <AdminEmpty>{promos.length ? "No promo codes match these filters." : "No promo codes yet."}</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={filtered.length}
        label="promos"
        hrefFor={(next) => withQuery("/admin/promos", { q, status: filter === "all" ? "" : filter }, next)}
      />
    </>
  );
}