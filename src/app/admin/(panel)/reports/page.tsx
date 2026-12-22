import type { Metadata } from "next";
import Link from "next/link";
import { AdminBadge, AdminMoney } from "@/components/admin/list-ui";
import { ReportsFilters } from "@/components/admin/reports-filters";
import { SalesChart } from "@/components/admin/sales-chart";
import {
  buildReportFilter,
  getCategoryReport,
  getCustomerReport,
  getProductReport,
  getPromoReport,
  getSalesReport,
  type ReportRange,
} from "@/lib/admin-reports";
import { requirePermission } from "@/lib/auth";
import type { SearchProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "sales", label: "Sales" },
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "customers", label: "Customers" },
  { id: "marketing", label: "Marketing" },
] as const;

const rangeLabels: Record<ReportRange, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  year: "This year",
  all: "All time",
  custom: "Custom range",
};

function Panel({
  children,
  className,
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        padded ? "p-4 sm:p-5" : "",
        className,
      )}
    >
      {children}
    </section>
  );
}

function SectionHead({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">{title}</h2>
        {hint ? <p className="mt-0.5 text-xs text-neutral-500">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-200 px-3 py-8 text-center text-sm text-neutral-500">
      {message}
    </div>
  );
}

function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400">
          Previous
        </Link>
      ) : null}
      <span className="text-xs text-neutral-500">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400">
          Next
        </Link>
      ) : null}
    </div>
  );
}

function MoneyCell({ cents }: { cents: number }) {
  return <AdminMoney cents={cents} size="sm" />;
}

export default async function AdminReportsPage({ searchParams }: SearchProps) {
  await requirePermission("reports:view");
  const params = await searchParams;
  const filter = buildReportFilter({
    range: firstParam(params.range),
    from: firstParam(params.from),
    to: firstParam(params.to),
  });
  const tab = tabs.some((item) => item.id === firstParam(params.tab)) ? firstParam(params.tab)! : "overview";
  const page = Math.max(1, Number(firstParam(params.page) || "1") || 1);
  const rangeLabel =
    filter.range === "custom" && filter.from && filter.to
      ? `${filter.from} → ${filter.to}`
      : rangeLabels[filter.range];

  let sales;
  let products;
  let categories;
  let customers;
  let promos;
  let loadError: string | null = null;

  try {
    [sales, products, categories, customers, promos] = await Promise.all([
      getSalesReport(filter, page, 15),
      getProductReport(filter, page, 15),
      getCategoryReport(filter, page, 15),
      getCustomerReport(filter, page, 15),
      getPromoReport(filter, page, 15),
    ]);
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Could not load reports.";
  }

  function hrefFor(next: { range?: ReportRange; tab?: string; page?: number; from?: string; to?: string }) {
    const sp = new URLSearchParams();
    const nextRange = next.range ?? filter.range;
    const nextTab = next.tab ?? tab;
    const nextPage = next.page ?? 1;
    const nextFrom = next.from ?? filter.from;
    const nextTo = next.to ?? filter.to;
    if (nextRange !== "30d") sp.set("range", nextRange);
    if (nextTab !== "overview") sp.set("tab", nextTab);
    if (nextRange === "custom") {
      if (nextFrom) sp.set("from", nextFrom);
      if (nextTo) sp.set("to", nextTo);
    }
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/reports?${qs}` : "/admin/reports";
  }

  function exportHref(format: "csv" | "excel" | "pdf", type: string) {
    const sp = new URLSearchParams({ type, format, range: filter.range });
    if (filter.range === "custom") {
      if (filter.from) sp.set("from", filter.from);
      if (filter.to) sp.set("to", filter.to);
    }
    return `/api/admin/reports/export?${sp.toString()}`;
  }

  const exportType =
    tab === "products"
      ? "products"
      : tab === "categories"
        ? "categories"
        : tab === "customers"
          ? "customers"
          : tab === "marketing"
            ? "promos"
            : "orders";

  const kpis = sales
    ? [
        {
          label: "Total revenue",
          cents: sales.summary.revenueCents,
          hint:
            sales.summary.revenueChangePct == null
              ? "Paid orders only"
              : `${sales.summary.revenueChangePct > 0 ? "+" : ""}${sales.summary.revenueChangePct}% vs prior`,
          accent: true,
        },
        {
          label: "Paid orders",
          value: String(sales.summary.paidOrders),
          hint: "Excludes pending / cancelled",
        },
        {
          label: "Pending",
          value: String(sales.summary.pendingCount),
          hint: "Awaiting payment",
          warn: sales.summary.pendingCount > 0,
        },
        {
          label: "Average order",
          cents: sales.summary.aovCents,
          hint: "Paid revenue ÷ paid orders",
        },
        {
          label: "Discounts",
          cents: sales.summary.discountCents,
          hint: "Promo discounts on paid orders",
        },
        {
          label: "Refunds",
          cents: sales.summary.refundCents,
          hint: "Paid then cancelled",
        },
      ]
    : [];

  const categoryMax = categories ? Math.max(...categories.top.map((row) => row.revenueCents), 1) : 1;
  const promoDiscountTotal = promos ? promos.allRangeOrders.reduce((sum, row) => sum + row.discountCents, 0) : 0;

  return (
    <>
      {/* Light analytics shell — avoids remapped text-white on dark heroes */}
      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-neutral-100 bg-gradient-to-br from-[#fffbeb]/90 via-white to-white px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8f7320]">Analytics</p>
              <h1 className="mt-1.5 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
                Reports
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-neutral-500">
                Live store analytics from paid checkout · <span className="font-semibold text-[#8f7320]">{rangeLabel}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <a
                href={exportHref("csv", exportType)}
                className="inline-flex rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
              >
                Export CSV
              </a>
              <a
                href={exportHref("excel", exportType)}
                className="inline-flex rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
              >
                Export Excel
              </a>
              <a
                href={exportHref("pdf", exportType)}
                className="inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-bold text-[#e8d48a] transition hover:brightness-110"
              >
                Export PDF
              </a>
            </div>
          </div>
        </div>

        <div className="border-b border-neutral-100 px-4 py-3 sm:px-6">
          <ReportsFilters range={filter.range} from={filter.from} to={filter.to} tab={tab} page={page} variant="light" />
        </div>

        <div className="-mx-px flex gap-0 overflow-x-auto px-2 [scrollbar-width:none] sm:px-3 [&::-webkit-scrollbar]:hidden">
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={hrefFor({ tab: item.id, page: 1 })}
              className={cn(
                "shrink-0 border-b-2 px-3.5 py-3 text-sm font-semibold transition sm:px-4",
                tab === item.id
                  ? "border-[#c9a227] text-neutral-950"
                  : "border-transparent text-neutral-500 hover:border-neutral-200 hover:text-neutral-800",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      {loadError ? (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Reports failed to load: {loadError}
        </div>
      ) : null}

      {!loadError && sales && products && categories && customers && promos ? (
        <>
          {(tab === "overview" || tab === "sales") && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {kpis.map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5",
                    item.accent
                      ? "border-[#e8d48a]/90 bg-gradient-to-b from-[#fffbeb] to-white"
                      : item.warn
                        ? "border-amber-200 bg-amber-50/40"
                        : "border-neutral-200",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 top-0 h-1",
                      item.accent ? "bg-[#c9a227]" : item.warn ? "bg-amber-400" : "bg-neutral-200",
                    )}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{item.label}</p>
                    {item.accent ? (
                      <span className="rounded-full bg-[#1c1f26] px-2 py-0.5 text-[10px] font-semibold text-[#e8d48a]">Paid</span>
                    ) : null}
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-tight text-neutral-950 sm:text-[1.65rem]">
                    {"cents" in item && item.cents != null ? (
                      <AdminMoney cents={item.cents} />
                    ) : (
                      <span className="font-[family-name:var(--font-syne)] tabular-nums">{item.value}</span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-neutral-500">{item.hint}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "overview" || tab === "sales" ? (
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <Panel>
                <SectionHead title="Revenue by day" hint="Paid orders only" />
                <div className="rounded-xl border border-neutral-100 bg-[#fafafa]/80 px-1 py-2 sm:px-2">
                  <SalesChart points={sales.salesChart} mode="revenue" />
                </div>
              </Panel>
              <Panel>
                <SectionHead title="Orders by day" hint="Paid order count" />
                <div className="rounded-xl border border-neutral-100 bg-[#fafafa]/80 px-1 py-2 sm:px-2">
                  <SalesChart points={sales.salesChart} mode="orders" />
                </div>
              </Panel>
              <Panel>
                <SectionHead title="Revenue comparison" hint="Current vs previous period" />
                <div className="rounded-xl border border-neutral-100 bg-[#fafafa]/80 px-1 py-2 sm:px-2">
                  <SalesChart points={sales.salesChart} mode="revenue" showCompare />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Current</p>
                    <div className="mt-1.5">
                      <AdminMoney cents={sales.summary.revenueCents} size="lg" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Previous</p>
                    <div className="mt-1.5">
                      <AdminMoney cents={sales.summary.prevRevenueCents} size="lg" />
                    </div>
                  </div>
                </div>
              </Panel>
              <Panel>
                <SectionHead title="Payment mix" hint="Share of paid revenue" />
                {sales.payments.length ? (
                  <ul className="space-y-3.5">
                    {sales.payments.map((row) => {
                      const share = sales.summary.revenueCents
                        ? Math.round((row.revenueCents / sales.summary.revenueCents) * 100)
                        : 0;
                      return (
                        <li key={row.method}>
                          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                            <span className="capitalize text-neutral-600">
                              {row.method || "unknown"} · {row.count}
                            </span>
                            <MoneyCell cents={row.revenueCents} />
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
                            <div className="h-full rounded-full bg-[#c9a227]" style={{ width: `${Math.max(share, 2)}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState message="No paid payment methods in this range." />
                )}
              </Panel>
            </div>
          ) : null}

          {tab === "sales" ? (
            <Panel className="mt-5" padded={false}>
              <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                <SectionHead title="Recent paid orders" hint="In this range" />
              </div>
              <div className="divide-y divide-neutral-100">
                {sales.recentOrders.length ? (
                  sales.recentOrders.map((order) => (
                    <Link
                      key={order.id}
                      href={`/admin/orders/${order.id}`}
                      className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-[#fafafa] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-neutral-950">{orderCode(order.id)}</span>
                          <AdminBadge tone="accent">{statusLabel(order.status)}</AdminBadge>
                          {order.promoCode ? <AdminBadge tone="neutral">{order.promoCode}</AdminBadge> : null}
                        </div>
                        <p className="mt-1 truncate text-sm text-neutral-600">{order.shippingName || order.email}</p>
                        <p className="mt-0.5 text-xs text-neutral-400">{formatDate(order.createdAt)}</p>
                      </div>
                      <MoneyCell cents={order.totalCents} />
                    </Link>
                  ))
                ) : (
                  <div className="px-4 py-6 sm:px-5">
                    <EmptyState message="No paid orders in this range." />
                  </div>
                )}
              </div>
              <div className="px-4 pb-4 sm:px-5">
                <Pagination page={sales.recentPagination.page} pages={sales.recentPagination.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </Panel>
          ) : null}

          {tab === "overview" || tab === "products" ? (
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <Panel>
                <SectionHead title="Best selling" hint="By units sold" />
                <ProductMini
                  rows={products.bestSelling.map((row) => ({
                    title: row.title,
                    metric: `${row.quantity} sold`,
                    cents: row.revenueCents,
                  }))}
                  empty="No product sales yet."
                />
              </Panel>
              <Panel>
                <SectionHead title="Top revenue" hint="By paid revenue" />
                <ProductMini
                  rows={products.topRevenue.map((row) => ({
                    title: row.title,
                    metric: row.category,
                    cents: row.revenueCents,
                  }))}
                  empty="No revenue products yet."
                />
              </Panel>
              <Panel className="border-amber-200 bg-gradient-to-b from-amber-50/70 to-white">
                <SectionHead title="Low stock" hint="Tracked inventory" />
                <ProductMini
                  rows={products.lowStock.map((row) => ({
                    title: row.name,
                    metric: row.sku || row.category.name,
                    value: `${row.stockQty} left`,
                    danger: row.stockQty <= 0,
                  }))}
                  empty="No low-stock tracked products."
                />
              </Panel>
              <Panel className="border-rose-200 bg-gradient-to-b from-rose-50/50 to-white">
                <SectionHead title="Out of stock" hint="Needs restock" />
                <ProductMini
                  rows={products.outOfStock.map((row) => ({
                    title: row.name,
                    metric: row.sku || row.category.name,
                    value: "0",
                    danger: true,
                  }))}
                  empty="No out-of-stock tracked products."
                />
              </Panel>
            </div>
          ) : null}

          {tab === "products" ? (
            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Product revenue", value: formatMoney(products.profit.revenueCents), hint: "Line items, before shipping" },
                { label: "Cost of goods", value: formatMoney(products.profit.costCents), hint: "From product cost prices" },
                { label: "Gross profit", value: formatMoney(products.profit.marginCents), hint: "Revenue minus cost" },
                {
                  label: "Margin",
                  value: products.profit.marginPct == null ? "—" : `${products.profit.marginPct}%`,
                  hint: products.profit.missingCost
                    ? `${products.profit.missingCost} product${products.profit.missingCost === 1 ? "" : "s"} missing a cost price`
                    : "All sold products have a cost",
                },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{item.label}</p>
                  <p className="mt-2 truncate font-sans text-xl font-bold tabular-nums text-neutral-950 sm:text-2xl">{item.value}</p>
                  <p className="mt-1.5 text-xs text-neutral-500">{item.hint}</p>
                </div>
              ))}
            </div>
          ) : null}

          {tab === "products" ? (
            <Panel className="mt-5" padded={false}>
              <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                <SectionHead title="Product performance" hint="From paid order line items" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                    <tr>
                      <th className="px-4 py-3 sm:px-5">Product</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Revenue</th>
                      <th className="px-4 py-3 sm:px-5">Est. margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {products.products.rows.map((row) => (
                      <tr key={`${row.puzzleId}-${row.title}`} className="hover:bg-[#fafafa]">
                        <td className="px-4 py-3 sm:px-5">
                          <p className="font-medium text-neutral-950">{row.title}</p>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            {row.category}
                            {row.sku ? ` · ${row.sku}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-neutral-600">{row.quantity}</td>
                        <td className="px-4 py-3">
                          <MoneyCell cents={row.revenueCents} />
                        </td>
                        <td className="px-4 py-3 sm:px-5">
                          <MoneyCell cents={row.marginCents} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {products.products.rows.length ? null : (
                  <div className="px-4 py-6 sm:px-5">
                    <EmptyState message="No product sales in this range." />
                  </div>
                )}
              </div>
              <div className="px-4 pb-4 sm:px-5">
                <Pagination page={products.products.page} pages={products.products.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </Panel>
          ) : null}

          {tab === "overview" || tab === "categories" ? (
            <Panel className="mt-5">
              <SectionHead title="Category reports" hint="Category-wise revenue & units" />
              {categories.top.length ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {categories.top.map((row) => {
                    const share = Math.max(6, Math.round((row.revenueCents / categoryMax) * 100));
                    return (
                      <div key={row.name} className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3.5 py-3.5">
                        <p className="font-medium text-neutral-950">{row.name}</p>
                        <div className="mt-2">
                          <AdminMoney cents={row.revenueCents} size="lg" />
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">{row.quantity} units</p>
                        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-neutral-200/80">
                          <div className="h-full rounded-full bg-[#c9a227]" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState message="No category sales in this range." />
              )}
            </Panel>
          ) : null}

          {tab === "categories" ? (
            <Panel className="mt-5" padded={false}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="border-b border-neutral-100 text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                    <tr>
                      <th className="px-4 py-3 sm:px-5">Category</th>
                      <th className="px-4 py-3">Units</th>
                      <th className="px-4 py-3 sm:px-5">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {categories.categories.rows.map((row) => (
                      <tr key={row.name} className="hover:bg-[#fafafa]">
                        <td className="px-4 py-3 font-medium text-neutral-950 sm:px-5">{row.name}</td>
                        <td className="px-4 py-3 tabular-nums text-neutral-600">{row.quantity}</td>
                        <td className="px-4 py-3 sm:px-5">
                          <MoneyCell cents={row.revenueCents} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {categories.categories.rows.length ? null : (
                  <div className="px-4 py-6 sm:px-5">
                    <EmptyState message="No category sales in this range." />
                  </div>
                )}
              </div>
              <div className="px-4 pb-4 sm:px-5">
                <Pagination page={categories.categories.page} pages={categories.categories.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </Panel>
          ) : null}

          {tab === "overview" || tab === "customers" ? (
            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: "New customers", value: String(customers.newCustomers), hint: "Accounts created in range" },
                { label: "Returning", value: String(customers.returningCustomers), hint: "Buyers with 2+ paid orders" },
                { label: "Unique buyers", value: String(customers.uniqueBuyers), hint: "Distinct emails in range" },
                { label: "Repeat rate", value: `${customers.repeatRatePct}%`, hint: "Share of buyers who came back" },
                { label: "Avg. customer value", value: formatMoney(customers.avgLtvCents), hint: "Spend per buyer in range" },
              ].map((item) => (
                <div key={item.label} className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-neutral-200" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{item.label}</p>
                  <p className="mt-3 truncate font-sans text-2xl font-bold tabular-nums text-neutral-950 sm:text-3xl">{item.value}</p>
                  <p className="mt-2 text-xs text-neutral-500">{item.hint}</p>
                </div>
              ))}
            </div>
          ) : null}

          {tab === "customers" ? (
            <Panel className="mt-5" padded={false}>
              <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                <SectionHead title="Top cities" hint="Where paid orders ship" />
              </div>
              {customers.cities.length ? (
                <ul className="divide-y divide-neutral-100">
                  {customers.cities.map((row, index) => {
                    const top = customers.cities[0]?.revenueCents || 1;
                    return (
                      <li key={row.city} className="flex items-center gap-3 px-4 py-2.5 text-sm sm:px-5">
                        <span className="w-5 shrink-0 text-xs font-semibold tabular-nums text-neutral-400">{index + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-neutral-900">
                            {row.city}
                            {row.region ? <span className="text-neutral-400">, {row.region}</span> : null}
                          </p>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                            <div className="h-full rounded-full bg-[#c9a227]" style={{ width: `${Math.max(4, (row.revenueCents / top) * 100)}%` }} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <MoneyCell cents={row.revenueCents} />
                          <p className="text-[11px] text-neutral-500">
                            {row.orders} order{row.orders === 1 ? "" : "s"}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-4 py-6 sm:px-5">
                  <EmptyState message="No shipped-to cities in this range." />
                </div>
              )}
            </Panel>
          ) : null}

          {tab === "customers" ? (
            <Panel className="mt-5" padded={false}>
              <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                <SectionHead title="Top customers" hint="Spend & recent purchases" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                    <tr>
                      <th className="px-4 py-3 sm:px-5">Customer</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Spend</th>
                      <th className="px-4 py-3 sm:px-5">Recent purchases</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {customers.topSpenders.rows.map((row) => (
                      <tr key={row.email} className="align-top hover:bg-[#fafafa]">
                        <td className="px-4 py-3 sm:px-5">
                          {row.userId ? (
                            <Link href={`/admin/customers/${row.userId}`} className="font-medium text-[#8f7320] hover:underline">
                              {row.name}
                            </Link>
                          ) : (
                            <span className="font-medium text-neutral-950">{row.name}</span>
                          )}
                          <p className="mt-0.5 text-xs text-neutral-400">{row.email}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-neutral-600">{row.orders}</td>
                        <td className="px-4 py-3">
                          <MoneyCell cents={row.spendCents} />
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-500 sm:px-5">
                          {row.history.map((item) => (
                            <div key={item.id} className="py-0.5">
                              <Link href={`/admin/orders/${item.id}`} className="font-medium text-[#8f7320] hover:underline">
                                {orderCode(item.id)}
                              </Link>{" "}
                              · <AdminMoney cents={item.totalCents} size="sm" className="inline-flex align-baseline" /> · {formatDate(item.createdAt)}
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {customers.topSpenders.rows.length ? null : (
                  <div className="px-4 py-6 sm:px-5">
                    <EmptyState message="No buyers in this range." />
                  </div>
                )}
              </div>
              <div className="px-4 pb-4 sm:px-5">
                <Pagination page={customers.topSpenders.page} pages={customers.topSpenders.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </Panel>
          ) : null}

          {tab === "overview" || tab === "marketing" ? (
            <div className="mt-5 grid gap-5 xl:grid-cols-3">
              <Panel className="xl:col-span-2">
                <SectionHead title="Coupon usage" hint={promos.rangeLabel} />
                {promos.allRangeOrders.length ? (
                  <ul className="space-y-2">
                    {promos.allRangeOrders.slice(0, 8).map((row) => (
                      <li key={row.code} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 text-sm">
                        <span className="font-semibold text-neutral-950">{row.code}</span>
                        <span className="text-neutral-500">{row.orders} orders</span>
                        <MoneyCell cents={row.discountCents} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState message="No coupon redemptions in this range." />
                )}
              </Panel>
              <Panel>
                <SectionHead title="Campaign snapshot" />
                <div className="space-y-3">
                  <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3.5 py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Active promo codes</p>
                    <p className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold text-neutral-950">
                      {promos.catalog.filter((row) => row.active).length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e8d48a]/60 bg-[#fffbeb]/70 px-3.5 py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Discount given</p>
                    <div className="mt-2">
                      <AdminMoney cents={promoDiscountTotal} size="lg" />
                    </div>
                  </div>
                </div>
              </Panel>
            </div>
          ) : null}

          {tab === "marketing" ? (
            <div className="mt-5 grid gap-5">
              <Panel padded={false}>
                <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                  <SectionHead title="Discount performance" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                      <tr>
                        <th className="px-4 py-3 sm:px-5">Code</th>
                        <th className="px-4 py-3">Orders</th>
                        <th className="px-4 py-3">Discount</th>
                        <th className="px-4 py-3 sm:px-5">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {promos.rangeOrders.rows.map((row) => (
                        <tr key={row.code} className="hover:bg-[#fafafa]">
                          <td className="px-4 py-3 font-medium text-neutral-950 sm:px-5">{row.code}</td>
                          <td className="px-4 py-3 tabular-nums text-neutral-600">{row.orders}</td>
                          <td className="px-4 py-3">
                            <MoneyCell cents={row.discountCents} />
                          </td>
                          <td className="px-4 py-3 sm:px-5">
                            <MoneyCell cents={row.revenueCents} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {promos.rangeOrders.rows.length ? null : (
                    <div className="px-4 py-6 sm:px-5">
                      <EmptyState message="No promo redemptions in this range." />
                    </div>
                  )}
                </div>
                <div className="px-4 pb-4 sm:px-5">
                  <Pagination page={promos.rangeOrders.page} pages={promos.rangeOrders.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
                </div>
              </Panel>
              <Panel padded={false}>
                <div className="border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                  <SectionHead title="Promo catalog" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                      <tr>
                        <th className="px-4 py-3 sm:px-5">Code</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Used</th>
                        <th className="px-4 py-3 sm:px-5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {promos.catalog.map((row) => (
                        <tr key={row.code} className="hover:bg-[#fafafa]">
                          <td className="px-4 py-3 font-medium text-neutral-950 sm:px-5">{row.code}</td>
                          <td className="px-4 py-3 text-neutral-600">{row.type}</td>
                          <td className="px-4 py-3 tabular-nums text-neutral-600">
                            {row.usedCount}
                            {row.usageLimit != null ? ` / ${row.usageLimit}` : ""}
                          </td>
                          <td className="px-4 py-3 sm:px-5">
                            <AdminBadge tone={row.active ? "ok" : "neutral"}>{row.active ? "Active" : "Inactive"}</AdminBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}

function ProductMini({
  rows,
  empty,
}: {
  rows: Array<{ title: string; metric: string; cents?: number; value?: string; danger?: boolean }>;
  empty: string;
}) {
  if (!rows.length) return <EmptyState message={empty} />;
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li
          key={`${row.title}-${row.metric}`}
          className="flex items-center justify-between gap-3 rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 text-sm"
        >
          <div className="min-w-0">
            <p className="truncate font-medium text-neutral-950">{row.title}</p>
            <p className="truncate text-xs text-neutral-400">{row.metric}</p>
          </div>
          {row.cents != null ? (
            <MoneyCell cents={row.cents} />
          ) : (
            <span
              className={cn(
                "inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
                row.danger ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800",
              )}
            >
              {row.value}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
