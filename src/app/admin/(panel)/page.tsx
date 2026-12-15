import type { Metadata } from "next";
import Link from "next/link";
import { SalesChart } from "@/components/admin/sales-chart";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminDashboard, parseDashboardRange, type DashboardRange } from "@/lib/admin-dashboard";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const ranges: Array<{ id: DashboardRange; label: string }> = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "all", label: "All" },
];

const quickLinks = [
  { href: "/admin/orders?status=fulfill", label: "Fulfill orders" },
  { href: "/admin/puzzles/new", label: "Add puzzle" },
  { href: "/admin/orders", label: "All orders" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export default async function DashboardPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const denied = firstParam(params.denied) === "1";
  const range = parseDashboardRange(firstParam(params.range));
  const [data, unreadOrders, latestAlerts] = await Promise.all([
    getAdminDashboard(range),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
    prisma.adminNotification.findMany({
      where: { type: "order.paid" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }),
  ]);

  const metrics = [
    {
      label: "Revenue",
      value: formatMoney(data.metrics.revenueCents),
      hint: `${data.metrics.paidOrders} paid orders`,
      href: "/admin/orders",
      tone: "accent" as const,
    },
    {
      label: "Average order",
      value: formatMoney(data.metrics.aovCents),
      hint: `${data.metrics.orders} total checkouts`,
      href: "/admin/reports",
      tone: "neutral" as const,
    },
    {
      label: "Products",
      value: String(data.metrics.products),
      hint: `${data.metrics.publishedProducts} live on store`,
      href: "/admin/puzzles",
      tone: "neutral" as const,
    },
    {
      label: "Customers",
      value: String(data.metrics.customers),
      hint: data.metrics.unreadEnquiries ? `${data.metrics.unreadEnquiries} unread enquiries` : "Store accounts",
      href: "/admin/customers",
      tone: data.metrics.unreadEnquiries ? ("warn" as const) : ("neutral" as const),
    },
  ];

  const pipeline = [
    { label: "Needs packing", value: data.fulfillment.open, href: "/admin/orders?status=fulfill", tone: "warn" as const },
    { label: "Packing", value: data.fulfillment.packing, href: "/admin/orders?status=packing", tone: "accent" as const },
    { label: "In transit", value: data.fulfillment.shipped, href: "/admin/orders?status=shipped", tone: "info" as const },
    { label: "Delivered today", value: data.fulfillment.deliveredToday, href: "/admin/orders?status=delivered", tone: "ok" as const },
  ];

  return (
    <>
      {denied ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You do not have permission for that admin area. Ask an owner to update your role.
        </p>
      ) : null}

      {unreadOrders > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8d48a] bg-gradient-to-r from-[#fffbeb] to-white px-4 py-3.5 shadow-[0_10px_30px_-24px_rgba(201,162,39,0.8)]">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-9 w-9 place-items-center rounded-full bg-[#1c1f26] text-xs font-bold text-[#e4c65a]">
              {unreadOrders > 9 ? "9+" : unreadOrders}
            </span>
            <div>
              <p className="text-sm font-semibold text-neutral-950">
                {unreadOrders} new paid {unreadOrders === 1 ? "order" : "orders"} waiting
              </p>
              <p className="mt-0.5 text-xs text-neutral-600">Pack, print slip, or mark fulfilled from Orders.</p>
            </div>
          </div>
          <Link
            href="/admin/orders?status=fulfill"
            className="inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a] transition hover:brightness-110"
          >
            Review orders →
          </Link>
        </div>
      ) : null}

      <AdminHeader
        title="Dashboard"
        description="A3 IQ Puzzle studio overview — sales, fulfillment, and catalog health."
        action={
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ranges.map((item) => (
              <Link
                key={item.id}
                href={item.id === "30d" ? "/admin" : `/admin?range=${item.id}`}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition",
                  range === item.id
                    ? "bg-[#1c1f26] text-[#f8fafc] shadow-sm"
                    : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={range === "30d" ? "/admin/reports" : `/admin/reports?range=${range}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
            >
              Reports →
            </Link>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#c9a227]/60 hover:text-[#8f7320]"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={cn(
              "group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-28px_rgba(15,23,42,0.35)]",
              metric.tone === "accent"
                ? "border-[#e8d48a]/80"
                : metric.tone === "warn"
                  ? "border-amber-200"
                  : "border-neutral-200 hover:border-[#c9a227]/45",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-y-0 left-0 w-1",
                metric.tone === "accent" ? "bg-[#c9a227]" : metric.tone === "warn" ? "bg-amber-400" : "bg-neutral-200 group-hover:bg-[#c9a227]",
              )}
            />
            <p className="pl-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{metric.label}</p>
            <p className="mt-2 pl-2 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
              {metric.value}
            </p>
            <p className="mt-2 pl-2 text-xs text-neutral-500">{metric.hint}</p>
          </Link>
        ))}
      </div>

      <section className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Fulfillment</h2>
            <p className="mt-1 text-sm text-neutral-500">Orders moving from paid → delivered.</p>
          </div>
          <Link href="/admin/orders" className="text-sm font-semibold text-[#8f7320] hover:underline">
            Open orders
          </Link>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {pipeline.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "rounded-xl border px-3.5 py-3 transition hover:shadow-sm",
                item.tone === "warn"
                  ? "border-amber-200 bg-amber-50/70"
                  : item.tone === "accent"
                    ? "border-[#e8d48a] bg-[#fffbeb]/80"
                    : item.tone === "info"
                      ? "border-sky-200 bg-sky-50/60"
                      : "border-emerald-200 bg-emerald-50/60",
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{item.label}</p>
              <p className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold text-neutral-950">{item.value}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_0.9fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Sales</h2>
              <p className="mt-1 text-sm text-neutral-500">Paid order totals by day.</p>
            </div>
            <p className="font-[family-name:var(--font-syne)] text-lg font-bold text-neutral-950">{formatMoney(data.metrics.revenueCents)}</p>
          </div>
          <div className="mt-4">
            <SalesChart points={data.salesChart} />
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Order alerts</h2>
            <Link href="/admin/orders?status=fulfill" className="text-sm font-semibold text-[#8f7320] hover:underline">
              To fulfill
            </Link>
          </div>
          <ul className="mt-4 space-y-2.5">
            {latestAlerts.length ? (
              latestAlerts.map((alert) => (
                <li key={alert.id}>
                  <Link
                    href={alert.href || "/admin/orders"}
                    className={cn(
                      "block rounded-xl border px-3 py-2.5 transition hover:border-[#c9a227]/50",
                      alert.readAt ? "border-neutral-100 bg-[#fafafa]" : "border-[#e8d48a]/70 bg-[#fffbeb]/70",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-neutral-900">{alert.title}</p>
                      {!alert.readAt ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#c9a227]" aria-label="Unread" /> : null}
                    </div>
                    {alert.body ? <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{alert.body}</p> : null}
                    <p className="mt-1 text-[11px] text-neutral-400">{formatDate(alert.createdAt)}</p>
                  </Link>
                </li>
              ))
            ) : (
              <li className="rounded-xl border border-dashed border-neutral-200 px-3 py-8 text-center text-sm text-neutral-500">
                Paid-order alerts appear here as soon as checkout clears.
              </li>
            )}
          </ul>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_0.85fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-[#8f7320] hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            {data.recentOrders.length ? (
              <table className="min-w-full text-left text-sm">
                <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                  <tr>
                    <th className="pb-2.5 pr-3 font-semibold">Order</th>
                    <th className="pb-2.5 pr-3 font-semibold">Customer</th>
                    <th className="pb-2.5 pr-3 font-semibold">Amount</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.recentOrders.map((order) => (
                    <tr key={order.id} className="align-top">
                      <td className="py-3 pr-3 font-semibold text-neutral-900">
                        <Link href={`/admin/orders/${order.id}`} className="hover:text-[#8f7320] hover:underline">
                          {orderCode(order.id)}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-neutral-600">
                        <span className="block font-medium text-neutral-800">{order.shippingName || order.email}</span>
                        <span className="block text-xs text-neutral-400">{formatDate(order.createdAt)}</span>
                      </td>
                      <td className="py-3 pr-3 font-semibold tabular-nums text-neutral-900">{formatMoney(order.totalCents)}</td>
                      <td className="py-3">
                        <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
                          {statusLabel(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="py-8 text-center text-sm text-neutral-500">No orders in this range.</p>
            )}
          </div>
        </section>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Top puzzles</h2>
            <ul className="mt-4 space-y-3">
              {data.topSelling.length ? (
                data.topSelling.map((item, index) => (
                  <li key={item.title} className="flex items-center gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1c1f26] text-[11px] font-bold text-[#e4c65a]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-neutral-900">{item.title}</p>
                      <p className="text-xs text-neutral-400">{item.quantity} sold</p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-neutral-900">{formatMoney(item.revenueCents)}</p>
                  </li>
                ))
              ) : (
                <li className="py-6 text-sm text-neutral-500">No paid sales yet.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Low stock</h2>
              <Link href="/admin/inventory" className="text-sm font-semibold text-[#8f7320] hover:underline">
                Inventory
              </Link>
            </div>
            {data.lowStock.length ? (
              <ul className="mt-4 space-y-3">
                {data.lowStock.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <Link href={`/admin/puzzles/${item.id}/edit`} className="font-medium text-neutral-950 hover:underline">
                        {item.name}
                      </Link>
                      <p className="truncate text-neutral-500">{item.sku || "No SKU"}</p>
                    </div>
                    <span className={item.stockQty <= 0 ? "font-bold text-rose-600" : "font-bold text-amber-700"}>{item.stockQty}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-neutral-600">All tracked products look healthy.</p>
            )}
          </section>
        </div>
      </div>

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
                  <p className="shrink-0 text-xs font-semibold text-neutral-600">{category._count.puzzles}</p>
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
          <ul className="mt-4 space-y-2 text-sm">
            {[
              { label: "Live blogs", value: data.content.liveBlogs, href: "/admin/blogs?status=published" },
              { label: "Scheduled", value: data.content.scheduledBlogs, href: "/admin/blogs?status=scheduled" },
              { label: "Photos", value: data.content.publishedPhotos, href: "/admin/photos?status=published" },
              { label: "Videos", value: data.content.publishedVideos, href: "/admin/videos?status=published" },
              { label: "FAQs", value: data.content.activeFaqs, href: "/admin/faqs?status=active" },
            ].map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 rounded-lg px-1 py-1.5">
                <Link href={item.href} className="text-neutral-600 transition hover:text-neutral-950">
                  {item.label}
                </Link>
                <span className="font-semibold tabular-nums text-neutral-950">{item.value}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">SEO health</h2>
            <Link href="/admin/seo" className="text-sm font-semibold text-[#8f7320] hover:underline">
              Open
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full border-[5px] border-[#c9a227] bg-[#fffbeb]">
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
          <ul className="mt-4 space-y-2">
            {data.seo.checks.map((check) => (
              <li key={check.label} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-neutral-600">{check.label}</span>
                <span className={check.ok ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>
                  {check.ok ? "Ready" : "Missing"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
