import type { Metadata } from "next";
import Link from "next/link";
import { ReportsFilters } from "@/components/admin/reports-filters";
import { SalesChart } from "@/components/admin/sales-chart";
import { AdminHeader } from "@/components/admin/shell";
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
import { firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "sales", label: "Sales" },
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "customers", label: "Customers" },
  { id: "marketing", label: "Marketing" },
] as const;

function cardClass() {
  return "rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]";
}

function EmptyState({ message }: { message: string }) {
  return <p className="px-1 py-8 text-sm text-neutral-500">{message}</p>;
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <h2 className="font-display text-lg font-semibold text-neutral-950">{title}</h2>
      {hint ? <p className="text-xs text-neutral-400">{hint}</p> : null}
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
        <Link href={hrefFor(page - 1)} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-neutral-700 hover:border-neutral-400">
          Previous
        </Link>
      ) : null}
      <span className="text-neutral-500">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-neutral-700 hover:border-neutral-400">
          Next
        </Link>
      ) : null}
    </div>
  );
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
        { label: "Total Revenue", value: formatMoney(sales.summary.revenueCents), hint: sales.summary.revenueChangePct == null ? "Paid orders only" : `${sales.summary.revenueChangePct > 0 ? "+" : ""}${sales.summary.revenueChangePct}% vs prior` },
        { label: "Paid Orders", value: String(sales.summary.paidOrders), hint: "Excludes pending / cancelled" },
        { label: "Pending Orders", value: String(sales.summary.pendingCount), hint: "Awaiting payment" },
        { label: "Average Order Value", value: formatMoney(sales.summary.aovCents), hint: "Paid revenue ÷ paid orders" },
        { label: "Total Discounts", value: formatMoney(sales.summary.discountCents), hint: "Promo discounts on paid orders" },
        { label: "Refund Amount", value: formatMoney(sales.summary.refundCents), hint: "Paid then cancelled" },
      ]
    : [];

  return (
    <>
      <AdminHeader
        title="Reports"
        description="Live store analytics from paid checkout records. Filters apply to every section and export."
        action={
          <div className="flex flex-wrap gap-2">
            <a href={exportHref("csv", exportType)} className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400">
              Export CSV
            </a>
            <a href={exportHref("excel", exportType)} className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400">
              Export Excel
            </a>
            <a href={exportHref("pdf", exportType)} className="rounded-xl bg-[#1c1f26] px-3.5 py-2 text-xs font-semibold text-[#e4c65a]">
              Export PDF
            </a>
          </div>
        }
      />

      <ReportsFilters range={filter.range} from={filter.from} to={filter.to} tab={tab} page={page} />

      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.id}
            href={hrefFor({ tab: item.id, page: 1 })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              tab === item.id ? "bg-[#c9a227] text-[#1c1f26]" : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {loadError ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Reports failed to load: {loadError}
        </div>
      ) : null}

      {!loadError && sales && products && categories && customers && promos ? (
        <>
          {(tab === "overview" || tab === "sales") && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {kpis.map((item) => (
                <div key={item.label} className={cardClass()}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{item.label}</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">{item.value}</p>
                  <p className="mt-1 text-xs text-neutral-500">{item.hint}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "overview" || tab === "sales" ? (
            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              <section className={cardClass()}>
                <SectionTitle title="Revenue by Day" hint="Paid orders only" />
                <SalesChart points={sales.salesChart} mode="revenue" />
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Orders by Day" />
                <SalesChart points={sales.salesChart} mode="orders" />
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Revenue Comparison" hint="Current vs previous period" />
                <SalesChart points={sales.salesChart} mode="revenue" showCompare />
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-neutral-50 px-3 py-2">
                    <p className="text-xs text-neutral-400">Current</p>
                    <p className="font-semibold text-neutral-950">{formatMoney(sales.summary.revenueCents)}</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 px-3 py-2">
                    <p className="text-xs text-neutral-400">Previous</p>
                    <p className="font-semibold text-neutral-950">{formatMoney(sales.summary.prevRevenueCents)}</p>
                  </div>
                </div>
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Sales Trend" hint="Payment mix" />
                {sales.payments.length ? (
                  <ul className="space-y-3">
                    {sales.payments.map((row) => {
                      const share = sales.summary.revenueCents ? Math.round((row.revenueCents / sales.summary.revenueCents) * 100) : 0;
                      return (
                        <li key={row.method}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="capitalize text-neutral-600">{row.method || "unknown"} · {row.count}</span>
                            <span className="font-medium text-neutral-950">{formatMoney(row.revenueCents)}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                            <div className="h-full rounded-full bg-[#c9a227]" style={{ width: `${share}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState message="No paid payment methods in this range." />
                )}
              </section>
            </div>
          ) : null}

          {tab === "sales" ? (
            <section className={`mt-5 ${cardClass()}`}>
              <SectionTitle title="Recent Paid Orders" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-wide text-neutral-400">
                    <tr>
                      <th className="pb-2 pr-3">Order</th>
                      <th className="pb-2 pr-3">Customer</th>
                      <th className="pb-2 pr-3">Promo</th>
                      <th className="pb-2 pr-3">Total</th>
                      <th className="pb-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {sales.recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-3 pr-3">
                          <Link href={`/admin/orders/${order.id}`} className="font-medium text-[#9a7b1f] hover:underline">
                            {orderCode(order.id)}
                          </Link>
                          <span className="mt-0.5 block text-xs text-neutral-400">{statusLabel(order.status)}</span>
                        </td>
                        <td className="py-3 pr-3 text-neutral-600">
                          {order.shippingName || order.email}
                          <span className="mt-0.5 block text-xs text-neutral-400">{order.email}</span>
                        </td>
                        <td className="py-3 pr-3 text-neutral-500">{order.promoCode || "—"}</td>
                        <td className="py-3 pr-3 font-medium text-neutral-950">{formatMoney(order.totalCents)}</td>
                        <td className="py-3 text-neutral-500">{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sales.recentOrders.length ? null : <EmptyState message="No paid orders in this range." />}
              </div>
              <Pagination page={sales.recentPagination.page} pages={sales.recentPagination.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
            </section>
          ) : null}

          {tab === "overview" || tab === "products" ? (
            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              <section className={cardClass()}>
                <SectionTitle title="Best Selling Products" />
                <ProductMini rows={products.bestSelling.map((row) => ({ title: row.title, metric: `${row.quantity} sold`, value: formatMoney(row.revenueCents) }))} empty="No product sales yet." />
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Top Revenue Products" />
                <ProductMini rows={products.topRevenue.map((row) => ({ title: row.title, metric: row.category, value: formatMoney(row.revenueCents) }))} empty="No revenue products yet." />
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Low Stock Products" />
                <ProductMini
                  rows={products.lowStock.map((row) => ({ title: row.name, metric: row.sku || row.category.name, value: `${row.stockQty} left` }))}
                  empty="No low-stock tracked products."
                />
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Out of Stock Products" />
                <ProductMini
                  rows={products.outOfStock.map((row) => ({ title: row.name, metric: row.sku || row.category.name, value: "0" }))}
                  empty="No out-of-stock tracked products."
                />
              </section>
            </div>
          ) : null}

          {tab === "products" ? (
            <section className={`mt-5 overflow-hidden ${cardClass()} p-0`}>
              <div className="border-b border-neutral-100 px-4 py-3">
                <SectionTitle title="Product Performance" hint="From paid order line items" />
              </div>
              <div className="overflow-x-auto px-1">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-wide text-neutral-400">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Revenue</th>
                      <th className="px-4 py-3">Est. margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.products.rows.map((row) => (
                      <tr key={`${row.puzzleId}-${row.title}`} className="border-t border-neutral-100">
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-950">{row.title}</p>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            {row.category}
                            {row.sku ? ` · ${row.sku}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{row.quantity}</td>
                        <td className="px-4 py-3 font-medium text-neutral-950">{formatMoney(row.revenueCents)}</td>
                        <td className="px-4 py-3 text-neutral-600">{formatMoney(row.marginCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {products.products.rows.length ? null : <EmptyState message="No product sales in this range." />}
              </div>
              <div className="px-4 pb-4">
                <Pagination page={products.products.page} pages={products.products.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </section>
          ) : null}

          {tab === "overview" || tab === "categories" ? (
            <section className={`mt-5 ${cardClass()}`}>
              <SectionTitle title="Category Reports" hint="Category-wise revenue & units" />
              {categories.top.length ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {categories.top.map((row) => (
                    <div key={row.name} className="rounded-xl border border-neutral-100 bg-neutral-50/80 px-3 py-3">
                      <p className="font-medium text-neutral-950">{row.name}</p>
                      <p className="mt-2 text-lg font-semibold text-neutral-950">{formatMoney(row.revenueCents)}</p>
                      <p className="mt-1 text-xs text-neutral-500">{row.quantity} units</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No category sales in this range." />
              )}
            </section>
          ) : null}

          {tab === "categories" ? (
            <section className={`mt-5 overflow-hidden ${cardClass()} p-0`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="border-b border-neutral-100 text-[11px] uppercase tracking-wide text-neutral-400">
                    <tr>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Units</th>
                      <th className="px-4 py-3">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.categories.rows.map((row) => (
                      <tr key={row.name} className="border-b border-neutral-100">
                        <td className="px-4 py-3 font-medium text-neutral-950">{row.name}</td>
                        <td className="px-4 py-3 text-neutral-600">{row.quantity}</td>
                        <td className="px-4 py-3 font-medium text-neutral-950">{formatMoney(row.revenueCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {categories.categories.rows.length ? null : <EmptyState message="No category sales in this range." />}
              </div>
              <div className="px-4 pb-4">
                <Pagination page={categories.categories.page} pages={categories.categories.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </section>
          ) : null}

          {tab === "overview" || tab === "customers" ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className={cardClass()}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">New Customers</p>
                <p className="mt-2 text-2xl font-semibold text-neutral-950">{customers.newCustomers}</p>
                <p className="mt-1 text-xs text-neutral-500">Accounts created in range</p>
              </div>
              <div className={cardClass()}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Returning Customers</p>
                <p className="mt-2 text-2xl font-semibold text-neutral-950">{customers.returningCustomers}</p>
                <p className="mt-1 text-xs text-neutral-500">Buyers with 2+ paid orders</p>
              </div>
              <div className={cardClass()}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Unique Buyers</p>
                <p className="mt-2 text-2xl font-semibold text-neutral-950">{customers.uniqueBuyers}</p>
                <p className="mt-1 text-xs text-neutral-500">Distinct emails in range</p>
              </div>
            </div>
          ) : null}

          {tab === "customers" ? (
            <section className={`mt-5 overflow-hidden ${cardClass()} p-0`}>
              <div className="border-b border-neutral-100 px-4 py-3">
                <SectionTitle title="Top Customers & Purchase History" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-wide text-neutral-400">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Spend</th>
                      <th className="px-4 py-3">Recent purchases</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.topSpenders.rows.map((row) => (
                      <tr key={row.email} className="border-t border-neutral-100 align-top">
                        <td className="px-4 py-3">
                          {row.userId ? (
                            <Link href={`/admin/customers/${row.userId}`} className="font-medium text-[#9a7b1f] hover:underline">
                              {row.name}
                            </Link>
                          ) : (
                            <span className="font-medium text-neutral-950">{row.name}</span>
                          )}
                          <p className="mt-0.5 text-xs text-neutral-400">{row.email}</p>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{row.orders}</td>
                        <td className="px-4 py-3 font-medium text-neutral-950">{formatMoney(row.spendCents)}</td>
                        <td className="px-4 py-3 text-xs text-neutral-500">
                          {row.history.map((item) => (
                            <div key={item.id} className="py-0.5">
                              <Link href={`/admin/orders/${item.id}`} className="text-[#9a7b1f] hover:underline">
                                {orderCode(item.id)}
                              </Link>{" "}
                              · {formatMoney(item.totalCents)} · {formatDate(item.createdAt)}
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {customers.topSpenders.rows.length ? null : <EmptyState message="No buyers in this range." />}
              </div>
              <div className="px-4 pb-4">
                <Pagination page={customers.topSpenders.page} pages={customers.topSpenders.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
              </div>
            </section>
          ) : null}

          {tab === "overview" || tab === "marketing" ? (
            <div className="mt-5 grid gap-4 xl:grid-cols-3">
              <section className={`xl:col-span-2 ${cardClass()}`}>
                <SectionTitle title="Coupon Usage" hint={promos.rangeLabel} />
                {promos.allRangeOrders.length ? (
                  <ul className="space-y-2">
                    {promos.allRangeOrders.slice(0, 8).map((row) => (
                      <li key={row.code} className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-3 py-2 text-sm">
                        <span className="font-medium text-neutral-950">{row.code}</span>
                        <span className="text-neutral-500">{row.orders} orders</span>
                        <span className="font-medium text-neutral-950">{formatMoney(row.discountCents)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState message="No coupon redemptions in this range." />
                )}
              </section>
              <section className={cardClass()}>
                <SectionTitle title="Campaign Performance" />
                <div className="space-y-3 text-sm">
                  <div className="rounded-xl bg-neutral-50 px-3 py-3">
                    <p className="text-xs text-neutral-400">Newsletter signups</p>
                    <p className="mt-1 text-xl font-semibold text-neutral-950">{promos.subscribers}</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 px-3 py-3">
                    <p className="text-xs text-neutral-400">Active promo codes</p>
                    <p className="mt-1 text-xl font-semibold text-neutral-950">{promos.catalog.filter((row) => row.active).length}</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 px-3 py-3">
                    <p className="text-xs text-neutral-400">Discount given</p>
                    <p className="mt-1 text-xl font-semibold text-neutral-950">
                      {formatMoney(promos.allRangeOrders.reduce((sum, row) => sum + row.discountCents, 0))}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {tab === "marketing" ? (
            <div className="mt-5 grid gap-5">
              <section className={`overflow-hidden ${cardClass()} p-0`}>
                <div className="border-b border-neutral-100 px-4 py-3">
                  <SectionTitle title="Discount Performance" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-wide text-neutral-400">
                      <tr>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Orders</th>
                        <th className="px-4 py-3">Discount</th>
                        <th className="px-4 py-3">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promos.rangeOrders.rows.map((row) => (
                        <tr key={row.code} className="border-t border-neutral-100">
                          <td className="px-4 py-3 font-medium text-neutral-950">{row.code}</td>
                          <td className="px-4 py-3 text-neutral-600">{row.orders}</td>
                          <td className="px-4 py-3 text-neutral-600">{formatMoney(row.discountCents)}</td>
                          <td className="px-4 py-3 font-medium text-neutral-950">{formatMoney(row.revenueCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {promos.rangeOrders.rows.length ? null : <EmptyState message="No promo redemptions in this range." />}
                </div>
                <div className="px-4 pb-4">
                  <Pagination page={promos.rangeOrders.page} pages={promos.rangeOrders.pages} hrefFor={(nextPage) => hrefFor({ page: nextPage })} />
                </div>
              </section>
              <section className={`overflow-hidden ${cardClass()} p-0`}>
                <div className="border-b border-neutral-100 px-4 py-3">
                  <SectionTitle title="Promo Catalog" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-wide text-neutral-400">
                      <tr>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Used</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promos.catalog.map((row) => (
                        <tr key={row.code} className="border-t border-neutral-100">
                          <td className="px-4 py-3 font-medium text-neutral-950">{row.code}</td>
                          <td className="px-4 py-3 text-neutral-600">{row.type}</td>
                          <td className="px-4 py-3 text-neutral-600">
                            {row.usedCount}
                            {row.usageLimit != null ? ` / ${row.usageLimit}` : ""}
                          </td>
                          <td className="px-4 py-3 text-neutral-600">{row.active ? "Active" : "Inactive"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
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
  rows: Array<{ title: string; metric: string; value: string }>;
  empty: string;
}) {
  if (!rows.length) return <EmptyState message={empty} />;
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={`${row.title}-${row.metric}`} className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-3 py-2 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium text-neutral-950">{row.title}</p>
            <p className="truncate text-xs text-neutral-400">{row.metric}</p>
          </div>
          <p className="shrink-0 font-semibold text-neutral-950">{row.value}</p>
        </li>
      ))}
    </ul>
  );
}
