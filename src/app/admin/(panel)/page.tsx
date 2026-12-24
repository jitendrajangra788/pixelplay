import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CirclePlus,
  MessagesSquare,
  PackageCheck,
  PenLine,
  Receipt,
  Store,
  TicketPercent,
  type LucideIcon,
} from "lucide-react";
import { AdminBadge, AdminMoney } from "@/components/admin/list-ui";
import { SalesChart } from "@/components/admin/sales-chart";
import { getAdminDashboard, istDayStart, paidStatuses, parseDashboardRange, realOrderWhere, type DashboardRange } from "@/lib/admin-dashboard";
import { pruneOrphanOrderAlerts } from "@/lib/admin-notifications";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { can, navPermissionFor } from "@/lib/permissions";
import { fulfillmentState, orderCode, paymentState } from "@/lib/order-tracking";
import { cn, firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const ranges: Array<{ id: DashboardRange; label: string; full: string }> = [
  { id: "7d", label: "7D", full: "Last 7 days" },
  { id: "30d", label: "30D", full: "Last 30 days" },
  { id: "90d", label: "90D", full: "Last 90 days" },
  { id: "all", label: "All", full: "All time" },
];

const IST_OFFSET_MS = 330 * 60 * 1000;
const divider = { borderColor: "rgba(255,255,255,0.1)" };

function istGreeting() {
  const hour = new Date(Date.now() + IST_OFFSET_MS).getUTCHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const actionIcons = {
  box: PackageCheck,
  plus: CirclePlus,
  receipt: Receipt,
  chat: MessagesSquare,
  pen: PenLine,
  tag: TicketPercent,
  layers: Boxes,
  store: Store,
} satisfies Record<string, LucideIcon>;

type IconName = keyof typeof actionIcons;

function ActionIcon({ name }: { name: IconName }) {
  const Icon = actionIcons[name];
  return <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />;
}

export default async function DashboardPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const denied = firstParam(params.denied) === "1";
  const range = parseDashboardRange(firstParam(params.range));
  const rangeMeta = ranges.find((item) => item.id === range) ?? ranges[1];
  const includeTest = firstParam(params.test) === "1";
  const todayStart = istDayStart();
  const rangeHref = (id: DashboardRange, test = includeTest) => {
    const query = new URLSearchParams();
    if (id !== "30d") query.set("range", id);
    if (test) query.set("test", "1");
    const text = query.toString();
    return text ? `/admin?${text}` : "/admin";
  };
  await pruneOrphanOrderAlerts();
  const [data, unreadOrders, latestAlerts, newsletterActive, restockWaiting, actor, todayAgg, awaitingPayment] = await Promise.all([
    getAdminDashboard(range, includeTest),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
    prisma.adminNotification.findMany({
      where: { type: "order.paid" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
    prisma.restockRequest.count({ where: { notifiedAt: null } }),
    getAdminActor(),
    prisma.shopOrder.aggregate({
      where: { createdAt: { gte: todayStart }, status: { in: [...paidStatuses] }, ...realOrderWhere(includeTest) },
      _sum: { totalCents: true, refundedCents: true },
      _count: true,
    }),
    prisma.shopOrder.count({ where: { status: "pending" } }),
  ]);

  const firstName = actor?.name?.split(" ")[0] || "there";
  const allowed = (href: string) => {
    const permission = navPermissionFor(href.split("?")[0]);
    return !permission || Boolean(actor && can(actor, permission));
  };
  const lowStockCount = data.lowStock.length;
  const seoMissing = data.seo.puzzlesMissingSeo + data.seo.blogsMissingSeo;

  const allQuickActions: Array<{ label: string; href: string; icon: IconName; badge?: number; primary?: boolean }> = [
    { label: "Fulfill orders", href: "/admin/orders?status=fulfill", icon: "box", badge: data.fulfillment.open, primary: true },
    { label: "Add product", href: "/admin/puzzles/new", icon: "plus" },
    { label: "All orders", href: "/admin/orders", icon: "receipt" },
    { label: "Enquiries", href: "/admin/enquiries", icon: "chat", badge: data.metrics.unreadEnquiries },
    { label: "New blog post", href: "/admin/blogs/new", icon: "pen" },
    { label: "Promo code", href: "/admin/promos/new", icon: "tag" },
    { label: "Inventory", href: lowStockCount ? "/admin/inventory?status=low" : "/admin/inventory", icon: "layers", badge: lowStockCount },
    { label: "View store", href: "/", icon: "store" },
  ];
  const quickActions = allQuickActions.filter((action) => allowed(action.href));

  const attention = [
    {
      show: data.fulfillment.open > 0,
      label: `${data.fulfillment.open} ${data.fulfillment.open === 1 ? "order" : "orders"} to pack`,
      hint: "Paid and waiting for dispatch",
      href: "/admin/orders?status=fulfill",
      tone: "warn" as const,
    },
    {
      show: data.metrics.unreadEnquiries > 0,
      label: `${data.metrics.unreadEnquiries} unread ${data.metrics.unreadEnquiries === 1 ? "enquiry" : "enquiries"}`,
      hint: "Customers waiting for a reply",
      href: "/admin/enquiries",
      tone: "info" as const,
    },
    {
      show: lowStockCount > 0,
      label: `${lowStockCount} ${lowStockCount === 1 ? "product" : "products"} low on stock`,
      hint: "Restock before they sell out",
      href: "/admin/inventory?status=low",
      tone: "danger" as const,
    },
    {
      show: awaitingPayment > 0,
      label: `${awaitingPayment} awaiting payment`,
      hint: "Checkouts not paid yet",
      href: "/admin/orders?status=pending",
      tone: "neutral" as const,
    },
    {
      show: seoMissing > 0,
      label: `${seoMissing} ${seoMissing === 1 ? "page" : "pages"} missing SEO`,
      hint: "Add titles and descriptions for Google",
      href: "/admin/seo",
      tone: "neutral" as const,
    },
  ].filter((item) => item.show && allowed(item.href));

  const topMax = Math.max(...data.topSelling.map((item) => item.revenueCents), 1);

  const metrics = [
    {
      label: "Revenue",
      value: <AdminMoney cents={data.metrics.revenueCents} size="lg" className="sm:text-[1.75rem]" />,
      hint:
        `${data.metrics.paidOrders} paid ${data.metrics.paidOrders === 1 ? "order" : "orders"}` +
        (data.metrics.revenueChange !== null ? ` · ${data.metrics.revenueChange >= 0 ? "▲" : "▼"} ${Math.abs(data.metrics.revenueChange)}% vs previous` : "") +
        (data.metrics.refundedCents ? " · net of refunds" : ""),
      href: range === "30d" ? "/admin/reports" : `/admin/reports?range=${range}`,
      accent: true,
    },
    {
      label: "Average order",
      value: <AdminMoney cents={data.metrics.aovCents} size="lg" className="sm:text-[1.75rem]" />,
      hint: `${data.metrics.orders} ${data.metrics.orders === 1 ? "checkout" : "checkouts"} started`,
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
      label: "Buyers",
      value: String(data.metrics.buyers),
      hint: `${data.metrics.accounts} ${data.metrics.accounts === 1 ? "account" : "accounts"} · ${data.metrics.newAccounts} new`,
      href: "/admin/customers",
      accent: false,
      warn: false,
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8d48a]">
              {new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date())}
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
              {istGreeting()}, {firstName}
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-[#c4bfb6]">
              {unreadOrders > 0 ? (
                <>
                  <span className="font-semibold text-[#e8d48a]">
                    {unreadOrders} new paid {unreadOrders === 1 ? "order" : "orders"}
                  </span>{" "}
                  waiting for you.
                </>
              ) : (
                "Here’s how the studio is doing today."
              )}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:items-end">
            <div className="-mx-0.5 flex max-w-full gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ranges.map((item) => (
              <Link
                key={item.id}
                href={rangeHref(item.id)}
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
            <Link
              href={range === "30d" ? "/admin/reports" : `/admin/reports?range=${range}`}
              className="group inline-flex items-center gap-1 text-xs font-semibold text-[#e8d48a] transition hover:text-[#f8e9b0]"
            >
              Full reports
              <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="relative grid grid-cols-3 border-t" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
          {[
            {
              label: "Sales today",
              value: (
                <AdminMoney
                  cents={(todayAgg._sum.totalCents || 0) - (todayAgg._sum.refundedCents || 0)}
                  size="lg"
                  className="!text-[#f8fafc] sm:text-2xl"
                />
              ),
            },
            { label: "Paid today", value: todayAgg._count },
            { label: "To pack", value: data.fulfillment.open, href: "/admin/orders?status=fulfill" },
          ].map((stat, index) => {
            const body = (
              <>
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9a9080] sm:text-[11px] sm:tracking-[0.14em]">{stat.label}</p>
                <div className="mt-1 truncate font-sans text-lg font-bold tabular-nums text-[#f8fafc] sm:text-2xl">{stat.value}</div>
              </>
            );
            return stat.href ? (
              <Link key={stat.label} href={stat.href} className="min-w-0 border-l px-3 py-3 transition hover:bg-[#ffffff0d] sm:px-5 sm:py-4" style={divider}>
                {body}
              </Link>
            ) : (
              <div key={stat.label} className={cn("min-w-0 px-3 py-3 sm:px-5 sm:py-4", index > 0 && "border-l")} style={divider}>
                {body}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick actions */}
      <nav aria-label="Quick actions" className="mt-4 grid grid-cols-4 gap-2 sm:gap-2.5 lg:grid-cols-8">
        {quickActions.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            className={cn(
              "group relative flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-3 text-center transition hover:-translate-y-0.5 sm:py-3.5",
              action.primary
                ? "border-[#e8d48a] bg-gradient-to-b from-[#fff8dc] to-[#fffbeb] hover:border-[#c9a227]"
                : "border-neutral-200 bg-white hover:border-[#c9a227]/50 hover:shadow-[0_14px_30px_-24px_rgba(15,23,42,0.45)]",
            )}
          >
            <span
              className={cn(
                "grid h-9 w-9 place-items-center rounded-xl transition",
                action.primary ? "bg-[#1c1f26] text-[#e8d48a]" : "bg-[#f5f5f4] text-neutral-700 group-hover:bg-[#1c1f26] group-hover:text-[#e8d48a]",
              )}
            >
              <ActionIcon name={action.icon} />
            </span>
            <span className="text-[11px] font-semibold leading-tight text-neutral-800 sm:text-xs">{action.label}</span>
            {action.badge ? (
              <span className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {action.badge > 99 ? "99+" : action.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>

      {/* Needs attention */}
      <section className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">Needs your attention</h2>
          {attention.length ? (
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600 ring-1 ring-rose-200">{attention.length}</span>
          ) : null}
        </div>
        {attention.length ? (
          <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {attention.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 transition hover:border-[#c9a227]/50 hover:bg-[#fffbeb]/60"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2.5 w-2.5 shrink-0 rounded-full",
                      item.tone === "warn" ? "bg-amber-400" : item.tone === "danger" ? "bg-rose-500" : item.tone === "info" ? "bg-sky-500" : "bg-neutral-400",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-neutral-900">{item.label}</span>
                    <span className="block truncate text-xs text-neutral-500">{item.hint}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-[#8f7320]" strokeWidth={2} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-3 text-sm font-medium text-emerald-800">
            <CircleCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" /> All caught up — nothing needs action right now.
          </p>
        )}
      </section>

      {/* KPI cards */}
      <div className="mt-6 mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
          {rangeMeta.full} · {includeTest ? "including test orders" : "real payments only"}
        </h2>
        {includeTest ? (
          <Link href={rangeHref(range, false)} className="text-xs font-semibold text-[#8f7320] hover:underline">
            Hide test orders
          </Link>
        ) : data.testOrders?.count ? (
          <Link href={rangeHref(range, true)} className="text-xs text-neutral-500 hover:text-[#8f7320]">
            {data.testOrders.count} test {data.testOrders.count === 1 ? "order" : "orders"} ({formatMoney(data.testOrders.totalCents)}) hidden ·{" "}
            <span className="font-semibold text-[#8f7320] underline-offset-2 hover:underline">Show</span>
          </Link>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={cn(
              "group relative min-w-0 overflow-hidden rounded-2xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-30px_rgba(15,23,42,0.4)] sm:p-5",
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
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400 sm:text-[11px] sm:tracking-[0.14em]">{metric.label}</p>
              <ArrowUpRight className="hidden h-4 w-4 shrink-0 text-neutral-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#8f7320] sm:block" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="mt-2 truncate font-sans text-xl font-bold tabular-nums tracking-tight text-neutral-950 sm:mt-3 sm:text-[1.75rem]">
              {metric.value}
            </div>
            <p className="mt-1 truncate text-[11px] text-neutral-500 sm:mt-2 sm:text-xs">{metric.hint}</p>
          </Link>
        ))}
      </div>

      {/* Audience strip */}
      <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:mt-3 sm:gap-3">
        {[
          { label: "Subscribers", value: newsletterActive, hint: "Newsletter list & CSV", href: "/admin/newsletter" },
          { label: "Waitlist", value: restockWaiting, hint: "Auto-emailed on restock", href: "/admin/inventory" },
          {
            label: "Payments",
            value: process.env.RAZORPAY_KEY_SECRET ? "Live" : "Demo",
            hint: process.env.RAZORPAY_KEY_SECRET ? "Razorpay connected" : "Set keys in Integrations",
            href: "/admin/integrations",
          },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group min-w-0 rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#c9a227]/45 sm:p-5"
          >
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400 sm:text-[11px]">{item.label}</p>
            <p className="mt-1.5 truncate font-sans text-lg font-bold tabular-nums text-neutral-950 sm:text-2xl">{item.value}</p>
            <p className="mt-0.5 hidden items-center gap-1 text-xs text-neutral-500 sm:flex">
              <span className="truncate">{item.hint}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-[#8f7320]" strokeWidth={2} aria-hidden="true" />
            </p>
          </Link>
        ))}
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
                  <ChevronRight
                    aria-hidden="true"
                    strokeWidth={2}
                    className="pointer-events-none absolute right-1.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-neutral-300 xl:block"
                  />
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
                    "mt-2 font-sans text-3xl font-bold tabular-nums tracking-tight",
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
                        <span className="shrink-0 text-[11px] font-semibold text-[#8f7320]">View</span>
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
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#fafafa] sm:gap-4 sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-neutral-950">{orderCode(order.id)}</span>
                      <AdminBadge tone={paymentState(order).tone}>{paymentState(order).label}</AdminBadge>
                      <AdminBadge tone={fulfillmentState(order.status).tone}>{fulfillmentState(order.status).label}</AdminBadge>
                    </div>
                    <p className="mt-1 truncate text-sm text-neutral-600">{order.shippingName || order.email}</p>
                    <p className="mt-0.5 text-xs text-neutral-400">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="shrink-0 text-right">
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
              <Link href="/admin/inventory?status=low" className="text-sm font-semibold text-[#8f7320] hover:underline">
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
                <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-neutral-950">{item.value}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950">SEO health</h2>
            <Link href="/admin/seo" className="text-sm font-semibold text-[#8f7320] hover:underline">
              View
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
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                  check.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800",
                )}
              >
                {check.ok ? (
                  <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <CircleAlert className="h-3 w-3" strokeWidth={2.25} aria-hidden="true" />
                )}
                {check.label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
