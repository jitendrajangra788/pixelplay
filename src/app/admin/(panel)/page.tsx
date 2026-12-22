import type { Metadata } from "next";
import Link from "next/link";
import { AdminBadge, AdminMoney } from "@/components/admin/list-ui";
import { SalesChart } from "@/components/admin/sales-chart";
import { getAdminDashboard, parseDashboardRange, type DashboardRange } from "@/lib/admin-dashboard";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { cn, firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const ranges: Array<{ id: DashboardRange; label: string; full: string }> = [
  { id: "7d", label: "7D", full: "Last 7 days" },
  { id: "30d", label: "30D", full: "Last 30 days" },
  { id: "90d", label: "90D", full: "Last 90 days" },
  { id: "all", label: "All", full: "All time" },
];

function statusTone(status: string): "neutral" | "ok" | "warn" | "danger" | "info" | "accent" {
  if (status === "delivered") return "ok";
  if (status === "cancelled") return "danger";
  if (status === "pending") return "warn";
  if (status === "shipped" || status === "packing") return "info";
  if (status === "paid") return "accent";
  return "neutral";
}

function adminStatusLabel(status: string) {
  if (status === "delivered") return "Completed";
  return statusLabel(status);
}

export default async function DashboardPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const denied = firstParam(params.denied) === "1";
  const range = parseDashboardRange(firstParam(params.range));
  const rangeMeta = ranges.find((item) => item.id === range) ?? ranges[1];
  const [data, unreadOrders, latestAlerts, newsletterActive, restockWaiting] = await Promise.all([
    getAdminDashboard(range),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
    prisma.adminNotification.findMany({
      where: { type: "order.paid" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
    prisma.restockRequest.count({ where: { notifiedAt: null } }),
  ]);

  const topMax = Math.max(...data.topSelling.map((item) => item.revenueCents), 1);

  const metrics = [
    {
      label: "Revenue",
      value: <AdminMoney cents={data.metrics.revenueCents} />,
      hint: `${data.metrics.paidOrders} paid orders`,
      href: "/admin/orders",
      accent: true,
    },
    {
      label: "Average order",
      value: <AdminMoney cents={data.metrics.aovCents} />,
      hint: `${data.metrics.orders} total checkouts`,
      href: "/admin/reports",
      accent: false,
    },
    {
      label: "Products",
      value: String(data.metrics.products),
      hint: `${data.metrics.publishedProducts} live on store`,
      href: "/admin/puzzles",
      accent: false,
    },
    {
      label: "Customers",
      value: String(data.metrics.customers),
      hint: data.metrics.unreadEnquiries ? `${data.metrics.unreadEnquiries} unread enquiries` : "Store accounts",
      href: "/admin/customers",
      accent: false,
      warn: Boolean(data.metrics.unreadEnquiries),
    },
  ];

  const pipeline = [
    {
      label: "Needs packing",
      short: "To pack",
      value: data.fulfillment.open,
      href: "/admin/orders?status=fulfill",
      tone: "warn" as const,
    },
    {
      label: "Packing",
      short: "Packing",
      value: data.fulfillment.packing,
      href: "/admin/orders?status=packing",
      tone: "accent" as const,
    },
    {
      label: "In transit",
      short: "Shipped",
      value: data.fulfillment.shipped,
      href: "/admin/orders?status=shipped",
      tone: "info" as const,
    },
    {
      label: "Delivered today",
      short: "Done today",
      value: data.fulfillment.deliveredToday,
      href: "/admin/orders?status=delivered",
      tone: "ok" as const,
    },
  ];

  const contentStats = [
    { label: "Live blogs", value: data.content.liveBlogs, href: "/admin/blogs?status=published" },
    { label: "Scheduled", value: data.content.scheduledBlogs, href: "/admin/blogs?status=scheduled" },
    { label: "Photos", value: data.content.publishedPhotos, href: "/admin/photos?status=published" },
    { label: "Videos", value: data.content.publishedVideos, href: "/admin/videos?status=published" },
    { label: "FAQs", value: data.content.activeFaqs, href: "/admin/faqs?status=active" },
  ];

  return (
    <>
      {denied ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You do not have permission for that admin area. Ask an owner to update your role.
        </p>
      ) : null}

      {/* Command hero */}
      <section className="admin-dark relative overflow-hidden rounded-2xl border border-[#1c1f26] bg-[#1c1f26] text-[#f3eee4] shadow-[0_20px_50px_-36px_rgba(15,23,42,0.9)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.28)_0%,transparent_68%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(232,212,138,0.12)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:p-6">
          <div className="min-w-0 max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8d48a]">A3 IQ Puzzle · Ops</p>
            <h1 className="mt-1.5 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
              Studio overview
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-[#c4bfb6]">
              Sales, fulfillment, and catalog health · <span className="text-[#e8d48a]">{rangeMeta.full}</span>
            </p>
            {unreadOrders > 0 ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#e8d48a]/35 bg-[#c9a227]/15 px-3 py-1.5 text-xs font-semibold text-[#e8d48a]">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#e8d48a] text-[10px] font-bold text-[#1c1f26]">
                  {unreadOrders > 9 ? "9+" : unreadOrders}
                </span>
                New paid {unreadOrders === 1 ? "order" : "orders"} waiting to fulfill
              </p>
            ) : (
              <p className="mt-3 text-xs text-[#9a9080]">No unread paid-order alerts right now.</p>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:items-end">
            <div className="-mx-0.5 flex max-w-full gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {ranges.map((item) => (
                <Link
                  key={item.id}
                  href={item.id === "30d" ? "/admin" : `/admin?range=${item.id}`}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    range === item.id
                      ? "bg-[#e8d48a] text-[#1c1f26]"
                      : "border border-[#ffffff2e] bg-[#ffffff0f] text-[#d7cfc2] hover:border-[#ffffff4d] hover:text-[#f8fafc]",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link
                href="/admin/orders?status=fulfill"
                className="inline-flex rounded-full bg-[#e8d48a] px-4 py-2 text-xs font-bold text-[#1c1f26] transition hover:bg-[#f0d56a]"
              >
                Fulfill orders →
              </Link>
              <Link
                href="/admin/puzzles/new"
                className="inline-flex rounded-full border border-[#ffffff33] bg-[#ffffff0f] px-4 py-2 text-xs font-semibold text-[#f3eee4] transition hover:bg-[#ffffff1a]"
              >
                Add puzzle
              </Link>
              <Link
                href={range === "30d" ? "/admin/reports" : `/admin/reports?range=${range}`}
                className="inline-flex rounded-full border border-[#ffffff33] bg-[#ffffff0f] px-4 py-2 text-xs font-semibold text-[#f3eee4] transition hover:bg-[#ffffff1a]"
              >
                Reports
              </Link>
              <Link
                href="/admin/settings"
                className="inline-flex rounded-full border border-[#ffffff33] bg-[#ffffff0f] px-4 py-2 text-xs font-semibold text-[#f3eee4] transition hover:bg-[#ffffff1a]"
              >
                Settings
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KPI cards */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={cn(
              "group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-30px_rgba(15,23,42,0.4)] sm:p-5",
              metric.accent
                ? "border-[#e8d48a]/90 bg-gradient-to-b from-[#fffbeb] to-white"
                : metric.warn
                  ? "border-amber-200"
                  : "border-neutral-200 hover:border-[#c9a227]/45",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-x-0 top-0 h-1",
                metric.accent ? "bg-[#c9a227]" : metric.warn ? "bg-amber-400" : "bg-neutral-200 group-hover:bg-[#c9a227]",
              )}
            />
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{metric.label}</p>
              <span className="text-[11px] font-medium text-neutral-300 transition group-hover:text-[#8f7320]">Open →</span>
            </div>
            <div className="mt-3 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-[1.75rem]">
              {metric.value}
            </div>
            <p className="mt-2 text-xs text-neutral-500">{metric.hint}</p>
          </Link>
        ))}
      </div>

      {/* Audience strip */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Link
          href="/admin/newsletter"
          className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#c9a227]/45 sm:p-5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Newsletter subscribers</p>
          <p className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold tabular-nums text-neutral-950">{newsletterActive}</p>
          <p className="mt-1 text-xs text-neutral-500">Footer signups — open the list &amp; export CSV →</p>
        </Link>
        <Link
          href="/admin/inventory"
          className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#c9a227]/45 sm:p-5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Restock waitlist</p>
          <p className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold tabular-nums text-neutral-950">{restockWaiting}</p>
          <p className="mt-1 text-xs text-neutral-500">Customers emailed automatically when stock returns →</p>
        </Link>
        <Link
          href="/admin/integrations"
          className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#c9a227]/45 sm:p-5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Payments</p>
          <p className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-neutral-950">
            {process.env.RAZORPAY_KEY_SECRET ? "Razorpay live" : "Demo gateway"}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Keys, WhatsApp &amp; email setup in Integrations →</p>
        </Link>
      </div>

      {/* Fulfillment pipeline */}
      <section className="mt-5 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Fulfillment</h2>
            <p className="mt-0.5 text-sm text-neutral-500">Paid → packing → shipped → delivered</p>
          </div>
          <Link href="/admin/orders" className="text-sm font-semibold text-[#8f7320] hover:underline">
            Open orders
          </Link>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-neutral-100 xl:grid-cols-4 xl:divide-y-0">
          {pipeline.map((item, index) => {
            const active = item.value > 0;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "relative px-4 py-4 transition sm:px-5 sm:py-5",
                  active
                    ? item.tone === "warn"
                      ? "bg-amber-50/80 hover:bg-amber-50"
                      : item.tone === "accent"
                        ? "bg-[#fffbeb]/90 hover:bg-[#fffbeb]"
                        : item.tone === "info"
                          ? "bg-sky-50/70 hover:bg-sky-50"
                          : "bg-emerald-50/70 hover:bg-emerald-50"
                    : "bg-white hover:bg-[#fafafa]",
                )}
              >
                {index < pipeline.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 text-neutral-300 xl:block"
                  >
                    →
                  </span>
                ) : null}
                <p
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-[0.12em]",
                    active
                      ? item.tone === "warn"
                        ? "text-amber-700"
                        : item.tone === "accent"
                          ? "text-[#8f7320]"
                          : item.tone === "info"
                            ? "text-sky-700"
                            : "text-emerald-700"
                      : "text-neutral-400",
                  )}
                >
                  {item.short}
                </p>
                <p
                  className={cn(
                    "mt-2 font-[family-name:var(--font-syne)] text-3xl font-bold tracking-tight",
                    active ? "text-neutral-950" : "text-neutral-300",
                  )}
                >
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-neutral-500">{item.label}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Sales + alerts */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_0.9fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Sales</h2>
              <p className="mt-0.5 text-sm text-neutral-500">Paid order totals by day · {rangeMeta.full.toLowerCase()}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Period total</p>
              <AdminMoney cents={data.metrics.revenueCents} size="lg" className="mt-0.5" />
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-neutral-100 bg-[#fafafa]/80 px-1 py-2 sm:px-2">
            <SalesChart points={data.salesChart} />
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Order alerts</h2>
              <p className="mt-0.5 text-xs text-neutral-500">Latest paid checkouts</p>
            </div>
            <Link href="/admin/orders?status=fulfill" className="text-sm font-semibold text-[#8f7320] hover:underline">
              To fulfill
            </Link>
          </div>
          <ul className="mt-4 space-y-2">
            {latestAlerts.length ? (
              latestAlerts.map((alert) => (
                <li key={alert.id}>
                  <Link
                    href={alert.href || "/admin/orders"}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-3 py-2.5 transition",
                      alert.readAt
                        ? "border-neutral-100 bg-[#fafafa] hover:border-neutral-200"
                        : "border-[#e8d48a]/70 bg-[#fffbeb]/80 hover:border-[#c9a227]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        alert.readAt ? "bg-neutral-300" : "bg-[#c9a227]",
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-neutral-900">{alert.title}</p>
                        <span className="shrink-0 text-[11px] font-semibold text-[#8f7320]">Open</span>
                      </div>
                      {alert.body ? <p className="mt-0.5 line-clamp-2 text-xs text-neutral-500">{alert.body}</p> : null}
                      <p className="mt-1 text-[11px] text-neutral-400">{formatDate(alert.createdAt)}</p>
                    </div>
                  </Link>
                </li>
              ))
            ) : (
              <li className="rounded-xl border border-dashed border-neutral-200 px-3 py-10 text-center text-sm text-neutral-500">
                Paid-order alerts appear here as soon as checkout clears.
              </li>
            )}
          </ul>
        </section>
      </div>

      {/* Recent orders + top / low stock */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_0.9fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Recent orders</h2>
              <p className="mt-0.5 text-xs text-neutral-500">Latest activity in this range</p>
            </div>
            <Link href="/admin/orders" className="text-sm font-semibold text-[#8f7320] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-neutral-100">
            {data.recentOrders.length ? (
              data.recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-[#fafafa] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-neutral-950">{orderCode(order.id)}</span>
                      <AdminBadge tone={statusTone(order.status)}>{adminStatusLabel(order.status)}</AdminBadge>
                    </div>
                    <p className="mt-1 truncate text-sm text-neutral-600">{order.shippingName || order.email}</p>
                    <p className="mt-0.5 text-xs text-neutral-400">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="sm:text-right">
                    <AdminMoney cents={order.totalCents} size="sm" />
                  </div>
                </Link>
              ))
            ) : (
              <p className="px-4 py-10 text-center text-sm text-neutral-500 sm:px-5">No orders in this range.</p>
            )}
          </div>
        </section>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Top puzzles</h2>
              <Link href="/admin/puzzles" className="text-sm font-semibold text-[#8f7320] hover:underline">
                Catalog
              </Link>
            </div>
            <ul className="mt-4 space-y-3.5">
              {data.topSelling.length ? (
                data.topSelling.map((item, index) => {
                  const share = Math.max(6, Math.round((item.revenueCents / topMax) * 100));
                  return (
                    <li key={item.title}>
                      <div className="flex items-center gap-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1c1f26] text-[11px] font-bold text-[#e4c65a]">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-medium text-neutral-900">{item.title}</p>
                            <AdminMoney cents={item.revenueCents} size="sm" className="shrink-0" />
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-400">{item.quantity} sold</p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                            <div className="h-full rounded-full bg-[#c9a227]" style={{ width: `${share}%` }} />
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })
              ) : (
                <li className="py-6 text-sm text-neutral-500">No paid sales yet.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50/80 to-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Low stock</h2>
              <Link href="/admin/inventory" className="text-sm font-semibold text-[#8f7320] hover:underline">
                Inventory
              </Link>
            </div>
            {data.lowStock.length ? (
              <ul className="mt-4 space-y-2.5">
                {data.lowStock.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white/80 px-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link href={`/admin/puzzles/${item.id}/edit`} className="font-medium text-neutral-950 hover:underline">
                        {item.name}
                      </Link>
                      <p className="truncate text-xs text-neutral-500">{item.sku || "No SKU"}</p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex min-w-[2.25rem] justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
                        item.stockQty <= 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {item.stockQty}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-neutral-600">All tracked products look healthy.</p>
            )}
          </section>
        </div>
      </div>

      {/* Footer trio */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Categories</h2>
            <Link href="/admin/categories" className="text-sm font-semibold text-[#8f7320] hover:underline">
              Manage
            </Link>
          </div>
          <ul className="mt-4 space-y-2">
            {data.categories.length ? (
              data.categories.slice(0, 6).map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">{category.name}</p>
                    <p className="truncate text-xs text-neutral-400">/{category.slug}</p>
                  </div>
                  <span className="inline-flex min-w-[1.75rem] justify-center rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-neutral-700 ring-1 ring-neutral-200">
                    {category._count.puzzles}
                  </span>
                </li>
              ))
            ) : (
              <li className="py-6 text-sm text-neutral-500">No active categories yet.</li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Content</h2>
            <Link href="/admin/blogs" className="text-sm font-semibold text-[#8f7320] hover:underline">
              Manage
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {contentStats.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-3 transition hover:border-[#c9a227]/45 hover:bg-[#fffbeb]/50"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">{item.label}</p>
                <p className="mt-1.5 font-[family-name:var(--font-syne)] text-xl font-bold tabular-nums text-neutral-950">{item.value}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">SEO health</h2>
            <Link href="/admin/seo" className="text-sm font-semibold text-[#8f7320] hover:underline">
              Open
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div
              className={cn(
                "grid h-[4.75rem] w-[4.75rem] place-items-center rounded-full border-[5px] bg-[#fffbeb]",
                data.seo.score >= 80 ? "border-emerald-400" : data.seo.score >= 50 ? "border-[#c9a227]" : "border-amber-300",
              )}
            >
              <span className="font-[family-name:var(--font-syne)] text-lg font-bold text-neutral-950">{data.seo.score}%</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-900">
                {data.seo.score >= 80 ? "Excellent" : data.seo.score >= 50 ? "Needs work" : "Incomplete"}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                {data.seo.puzzlesMissingSeo} puzzles · {data.seo.blogsMissingSeo} blogs missing SEO
              </p>
            </div>
          </div>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {data.seo.checks.map((check) => (
              <li
                key={check.label}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                  check.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800",
                )}
              >
                {check.ok ? "✓ " : "· "}
                {check.label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
