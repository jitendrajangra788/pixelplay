import type { Metadata } from "next";
import Link from "next/link";
import { SalesChart } from "@/components/admin/sales-chart";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminDashboard, parseDashboardRange, type DashboardRange } from "@/lib/admin-dashboard";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const ranges: Array<{ id: DashboardRange; label: string }> = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "all", label: "All" },
];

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
      take: 4,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }),
  ]);

  const metrics = [
    {
      label: "Total revenue",
      value: formatMoney(data.metrics.revenueCents),
      hint: `${data.metrics.paidOrders} paid orders`,
      href: "/admin/orders",
    },
    {
      label: "Average order",
      value: formatMoney(data.metrics.aovCents),
      hint: `${data.metrics.paidOrders} paid · ${data.metrics.orders} total`,
      href: "/admin/reports",
    },
    {
      label: "Products",
      value: String(data.metrics.products),
      hint: `${data.metrics.publishedProducts} published`,
      href: "/admin/puzzles",
    },
    {
      label: "Customers",
      value: String(data.metrics.customers),
      hint: data.metrics.unreadEnquiries ? `${data.metrics.unreadEnquiries} unread enquiries` : "Store accounts",
      href: "/admin/customers",
    },
  ];

  return (
    <>
      {denied ? (
        <p className="mb-4 rounded-xl border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          You do not have permission for that admin area. Ask an owner to update your role.
        </p>
      ) : null}
      {unreadOrders > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-neutral-950">
              {unreadOrders} new paid {unreadOrders === 1 ? "order" : "orders"} waiting
            </p>
            <p className="mt-0.5 text-xs text-neutral-600">Open Orders to pack, track, or mark read.</p>
          </div>
          <Link
            href="/admin/orders?status=fulfill"
            className="inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]"
          >
            Review orders →
          </Link>
        </div>
      ) : null}
      <AdminHeader
        title="Dashboard"
        description="Live store metrics from your database — no placeholder sales figures."
        action={
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ranges.map((item) => (
              <Link
                key={item.id}
                href={item.id === "30d" ? "/admin" : `/admin?range=${item.id}`}
                className={
                  range === item.id
                    ? "shrink-0 rounded-full bg-[#1c1f26] px-3.5 py-2 text-xs font-semibold text-[#f8fafc]"
                    : "shrink-0 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
                }
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={range === "30d" ? "/admin/reports" : `/admin/reports?range=${range}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
            >
              Full reports
              <span aria-hidden>→</span>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)] transition hover:border-[#c9a227]/60"
          >
            <p className="text-sm text-neutral-500">{metric.label}</p>
            <p className="mt-2 font-display text-3xl tracking-tight text-neutral-950">{metric.value}</p>
            <p className="mt-2 text-xs text-neutral-400">{metric.hint}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-neutral-950">Sales analytics</h2>
              <p className="mt-1 text-sm text-neutral-500">Paid order totals by day.</p>
            </div>
            <p className="text-sm font-semibold text-neutral-950">{formatMoney(data.metrics.revenueCents)}</p>
          </div>
          <div className="mt-4">
            <SalesChart points={data.salesChart} />
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl text-neutral-950">Category tree</h2>
            <Link href="/admin/categories" className="text-sm font-medium text-[#9a7b1f] hover:underline">
              Manage
            </Link>
          </div>
          <ul className="mt-4 space-y-2">
            {data.categories.length ? (
              data.categories.map((category) => (
                <li key={category.id} className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{category.name}</p>
                      <p className="text-xs text-neutral-400">/{category.slug}</p>
                    </div>
                    <p className="text-xs font-semibold text-neutral-600">{category._count.puzzles} products</p>
                  </div>
                </li>
              ))
            ) : (
              <li className="py-8 text-sm text-neutral-500">No active categories yet.</li>
            )}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Needs packing", value: data.fulfillment.open, href: "/admin/orders?status=fulfill" },
          { label: "Packing now", value: data.fulfillment.packing, href: "/admin/orders?status=packing" },
          { label: "In transit", value: data.fulfillment.shipped, href: "/admin/orders?status=shipped" },
          { label: "Delivered today", value: data.fulfillment.deliveredToday, href: "/admin/orders?status=delivered" },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-[#c9a227]/60"
          >
            <p className="text-sm text-neutral-500">{item.label}</p>
            <p className="mt-1 font-display text-2xl text-neutral-950">{item.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl text-neutral-950">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-medium text-[#9a7b1f] hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            {data.recentOrders.length ? (
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-neutral-400">
                  <tr>
                    <th className="pb-2 pr-3 font-medium">Order</th>
                    <th className="pb-2 pr-3 font-medium">Customer</th>
                    <th className="pb-2 pr-3 font-medium">Amount</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 pr-3 font-medium text-neutral-900">
                        <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                          {orderCode(order.id)}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-neutral-600">
                        <span className="block">{order.shippingName || order.email}</span>
                        <span className="block text-xs text-neutral-400">{formatDate(order.createdAt)}</span>
                      </td>
                      <td className="py-3 pr-3 text-neutral-900">{formatMoney(order.totalCents)}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700">
                          {statusLabel(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="py-8 text-sm text-neutral-500">No orders in this range.</p>
            )}
          </div>
        </section>

        <div className="grid gap-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl text-neutral-950">Order alerts</h2>
              <Link href="/admin/orders?status=fulfill" className="text-sm font-medium text-[#9a7b1f] hover:underline">
                To fulfill
              </Link>
            </div>
            <ul className="mt-4 space-y-3">
              {latestAlerts.length ? (
                latestAlerts.map((alert) => (
                  <li key={alert.id}>
                    <Link
                      href={alert.href || "/admin/orders"}
                      className="block rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 transition hover:border-[#c9a227]/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-neutral-900">{alert.title}</p>
                        {!alert.readAt ? (
                          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#c9a227]" aria-label="Unread" />
                        ) : null}
                      </div>
                      {alert.body ? <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{alert.body}</p> : null}
                      <p className="mt-1 text-[11px] text-neutral-400">{formatDate(alert.createdAt)}</p>
                    </Link>
                  </li>
                ))
              ) : (
                <li className="py-6 text-sm text-neutral-500">Paid-order alerts show up here as soon as checkout clears.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="font-display text-xl text-neutral-950">Top selling puzzles</h2>
            <ul className="mt-4 space-y-3">
              {data.topSelling.length ? (
                data.topSelling.map((item) => (
                  <li key={item.title} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900">{item.title}</p>
                      <p className="text-xs text-neutral-400">{item.quantity} sold</p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-neutral-900">{formatMoney(item.revenueCents)}</p>
                  </li>
                ))
              ) : (
                <li className="py-6 text-sm text-neutral-500">No paid sales yet.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl text-neutral-950">SEO health</h2>
              <Link href="/admin/seo" className="text-sm font-medium text-[#9a7b1f] hover:underline">
                Open SEO
              </Link>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-[#c9a227] bg-[#fbf7ea]">
                <span className="text-lg font-semibold text-neutral-950">{data.seo.score}%</span>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-900">{data.seo.score >= 80 ? "Excellent" : data.seo.score >= 50 ? "Needs work" : "Incomplete"}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {data.seo.puzzlesMissingSeo} puzzles · {data.seo.blogsMissingSeo} blogs missing SEO fields
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {data.seo.checks.map((check) => (
                <li key={check.label} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-neutral-600">{check.label}</span>
                  <span className={check.ok ? "font-medium text-emerald-600" : "font-medium text-amber-600"}>{check.ok ? "Ready" : "Missing"}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg text-neutral-950">Content</h2>
              <Link href="/admin/blogs" className="text-sm font-medium text-[#9a7b1f] hover:underline">
                Manage
              </Link>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                { label: "Live blog posts", value: data.content.liveBlogs, href: "/admin/blogs?status=published" },
                { label: "Scheduled posts", value: data.content.scheduledBlogs, href: "/admin/blogs?status=scheduled" },
                { label: "Published photos", value: data.content.publishedPhotos, href: "/admin/photos?status=published" },
                { label: "Published videos", value: data.content.publishedVideos, href: "/admin/videos?status=published" },
                { label: "Active FAQs", value: data.content.activeFaqs, href: "/admin/faqs?status=active" },
              ].map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3">
                  <Link href={item.href} className="text-neutral-600 hover:text-neutral-950">
                    {item.label}
                  </Link>
                  <span className="font-semibold text-neutral-950">{item.value}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-dashed border-neutral-300 bg-[#fafafa] p-5">
            <h2 className="font-display text-lg text-neutral-950">Low stock alerts</h2>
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
                    <span className={item.stockQty <= 0 ? "font-semibold text-rose-600" : "font-semibold text-amber-600"}>
                      {item.stockQty}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-neutral-500">
                No low-stock products. Enable tracking on a product to monitor quantity here.
              </p>
            )}
            <Link href="/admin/inventory" className="mt-4 inline-block text-sm font-semibold text-neutral-900 underline">
              Open inventory
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
