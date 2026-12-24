import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClearCart } from "@/components/site/clear-cart";
import { EmptyNote } from "@/components/site/chrome";
import { OrderCard } from "@/components/site/order-card";
import { WhatsAppIcon } from "@/components/site/whatsapp-float";
import { getAccount } from "@/lib/account";
import { getAccountOrders } from "@/lib/account-orders";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { getSettings } from "@/lib/queries";
import { firstParam, formatMoney } from "@/lib/utils";
import { normalizeStatus, orderCode, statusLabel } from "@/lib/order-tracking";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Account" };

const cardClass = "rounded-2xl border border-[#d4af37]/20 bg-gradient-to-b from-[#15120d] to-[#0f0d0a]";

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICON = {
  box: "M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9",
  truck: "M3 6.5h11v9H3zM14 9.5h3.5l3 3v3H14M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  check: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 2.8 2.8L16.5 9",
  wallet: "M4 7.5h15a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5h11M16 13.5h.01",
  pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  phone: "M5 4.5h3l1.5 4-2 1.2a10 10 0 0 0 5 5l1.2-2 4 1.5v3A1.5 1.5 0 0 1 16.2 19 13.5 13.5 0 0 1 3.5 6.3 1.5 1.5 0 0 1 5 4.5Z",
  heart: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z",
  bag: "M5.5 8h13l-1 12h-11l-1-12ZM9 8V6.5a3 3 0 0 1 6 0V8",
  arrow: "M5 12h14m-5-5 5 5-5 5",
};

export default async function AccountPage({ searchParams }: SearchProps) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account");

  const placed = firstParam((await searchParams).placed) === "1";
  const [orders, defaultAddress, addressCount, settings] = await Promise.all([
    getAccountOrders(account.id, account.email),
    prisma.userAddress.findFirst({ where: { userId: account.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
    prisma.userAddress.count({ where: { userId: account.id } }),
    getSettings(),
  ]);
  const active = orders.filter((order) => !["delivered", "cancelled"].includes(normalizeStatus(order.status)));
  const delivered = orders.filter((order) => normalizeStatus(order.status) === "delivered");
  const spent = orders
    .filter((order) => normalizeStatus(order.status) !== "cancelled" && normalizeStatus(order.status) !== "pending")
    .reduce((sum, order) => sum + order.totalCents, 0);
  const spotlight = !placed
    ? active.find((order) => ["paid", "packing", "shipped"].includes(normalizeStatus(order.status)))
    : null;
  const spotlightStatus = spotlight ? normalizeStatus(spotlight.status) : null;
  const spotlightMessage =
    spotlightStatus === "shipped"
      ? spotlight?.trackingCode
        ? `Your order is on the way — tracking ${spotlight.trackingCode}.`
        : "Your order is on the way. Open tracking for carrier details."
      : spotlightStatus === "packing"
        ? "We’re packing your puzzle now. You’ll get a tracking ID when it ships."
        : "Payment confirmed. Packing starts next — track progress below.";

  const shipName = defaultAddress?.name || account.name;
  const shipPhone = defaultAddress?.phone || account.phone;
  const shipLines = defaultAddress
    ? [
        [defaultAddress.address1, defaultAddress.address2].filter(Boolean).join(", "),
        [defaultAddress.city, defaultAddress.region, defaultAddress.postalCode].filter(Boolean).join(", "),
      ].filter(Boolean)
    : account.address
      ? [account.address]
      : [];
  const help = whatsappLink(settings.whatsappNumber || settings.contactPhone, `Hi A3 IQ Puzzle, I need help with my account (${account.email}).`);

  const stats = [
    { label: "Orders", value: String(orders.length), hint: "All time", icon: ICON.box, tone: "from-[#d4af37]/25 text-[#f0d56a] ring-[#d4af37]/30" },
    { label: "In progress", value: String(active.length), hint: active.length ? "On the way to you" : "Nothing pending", icon: ICON.truck, tone: "from-sky-400/20 text-sky-300 ring-sky-400/25" },
    { label: "Delivered", value: String(delivered.length), hint: "Completed orders", icon: ICON.check, tone: "from-emerald-400/20 text-emerald-300 ring-emerald-400/25" },
    { label: "Total spent", value: formatMoney(spent), hint: "Paid orders", icon: ICON.wallet, tone: "from-amber-300/20 text-amber-200 ring-amber-300/25" },
  ];
  const quickLinks = [
    { href: "/account/orders", title: "Track orders", note: active.length ? `${active.length} in progress` : "Status & invoices", icon: ICON.truck },
    { href: "/account/addresses", title: "Addresses", note: addressCount ? `${addressCount} saved` : "Add a delivery address", icon: ICON.pin },
    { href: "/wishlist", title: "Wishlist", note: "Puzzles you saved", icon: ICON.heart },
    { href: "/puzzles", title: "Shop puzzles", note: "New challenges", icon: ICON.bag },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <ClearCart when={placed} />

      {placed ? (
        <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Order placed. Tracking is live below — packing starts right after payment.
        </p>
      ) : null}

      {spotlight ? (
        <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-gradient-to-r from-[#2a2110] via-[#17130c] to-[#0f0d0a] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d4af37]/15 text-[#f0d56a] ring-1 ring-[#d4af37]/35">
                <Icon d={ICON.truck} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#f5f3eb] sm:text-base">
                  Order {orderCode(spotlight.id)} · <span className="text-[#f0d56a]">{statusLabel(spotlight.status)}</span>
                </p>
                <p className="mt-0.5 text-xs leading-5 text-[#c4b8a4] sm:text-sm">{spotlightMessage}</p>
              </div>
            </div>
            <Link
              href={`/account/orders/${spotlight.id}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
            >
              Track order <Icon d={ICON.arrow} className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`${cardClass} group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45 hover:shadow-[0_18px_40px_-24px_rgba(212,175,55,0.55)] sm:p-5`}
          >
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/50 to-transparent opacity-0 transition group-hover:opacity-100" />
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 pt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9a9080] sm:text-[11px] sm:tracking-[0.16em]">{stat.label}</p>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br to-transparent ring-1 ${stat.tone}`}>
                <Icon d={stat.icon} className="h-[18px] w-[18px]" />
              </span>
            </div>
            <p className="mt-2 whitespace-nowrap text-[1.6rem] font-semibold leading-none tracking-tight text-[#f5f3eb] tabular-nums sm:text-[1.9rem]">{stat.value}</p>
            <p className="mt-2 truncate text-[11px] text-[#7d7466] sm:text-xs">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className={`${cardClass} flex flex-col p-5 sm:p-6`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#d4af37]/10 text-[#e8d48a]">
                <Icon d={ICON.pin} className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-[#f5f3eb] sm:text-base">Delivery address</h2>
            </div>
            {defaultAddress?.isDefault ? (
              <span className="rounded-full border border-[#d4af37]/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e8d48a]">Default</span>
            ) : null}
          </div>
          {shipLines.length ? (
            <div className="mt-4 space-y-1 text-sm leading-6 text-[#c9c1b3]">
              {shipName ? <p className="font-semibold text-[#f3eee4]">{shipName}</p> : null}
              {shipLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {shipPhone ? (
                <p className="flex items-center gap-1.5 pt-1 text-[#a89f90]">
                  <Icon d={ICON.phone} className="h-3.5 w-3.5" /> {shipPhone}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-sm leading-6 text-[#a89f90]">No address saved yet. Add one to check out faster.</p>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link
              href="/account/addresses"
              className="inline-flex items-center rounded-full border border-[#d4af37]/40 px-4 py-2 text-xs font-semibold text-[#e8d48a] transition hover:border-[#d4af37]/70 hover:bg-[#d4af37]/10"
            >
              {shipLines.length ? "Manage addresses" : "Add address"}
            </Link>
            <Link
              href="/account/profile"
              className="inline-flex items-center rounded-full px-4 py-2 text-xs font-semibold text-[#c9c1b3] transition hover:text-[#e8d48a]"
            >
              Edit profile
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {quickLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${cardClass} group flex flex-col justify-between gap-4 p-4 transition hover:-translate-y-0.5 hover:border-[#d4af37]/50`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d4af37]/10 text-[#f0d56a] transition group-hover:bg-[#d4af37]/20">
                <Icon d={item.icon} />
              </span>
              <span>
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-[#f5f3eb]">
                  {item.title}
                  <Icon d={ICON.arrow} className="h-4 w-4 text-[#8a8276] transition group-hover:translate-x-0.5 group-hover:text-[#e8d48a]" />
                </span>
                <span className="mt-0.5 block text-xs text-[#9a9080]">{item.note}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span aria-hidden="true" className="mb-2.5 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
            <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold tracking-tight text-[#f5f3eb] sm:text-2xl">Recent orders</h2>
            <p className="mt-1.5 text-sm leading-6 text-[#9a9080]">Live status for every order on this account.</p>
          </div>
          {orders.length ? (
            <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#e8d48a] hover:underline hover:underline-offset-4">
              View all <Icon d={ICON.arrow} className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
        {orders.length ? (
          <ul className="mt-5 space-y-3">
            {orders.slice(0, 5).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <div className="mt-5">
            <EmptyNote href="/puzzles" action="Browse puzzles">
              No orders yet. When you check out while logged in, they show up here.
            </EmptyNote>
          </div>
        )}
      </section>

      {help ? (
        <div className={`${cardClass} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}>
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#25D366]/15 text-[#25D366]">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#f5f3eb] sm:text-base">Need help with an order?</p>
              <p className="mt-0.5 text-xs leading-5 text-[#a89f90] sm:text-sm">Message the A3 team on WhatsApp about orders, delivery or exchanges.</p>
            </div>
          </div>
          <a
            href={help}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-[#06260f] transition hover:brightness-110"
          >
            <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>
      ) : null}
    </div>
  );
}
