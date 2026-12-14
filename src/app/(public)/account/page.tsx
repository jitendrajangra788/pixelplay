import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClearCart } from "@/components/site/clear-cart";
import { EmptyNote } from "@/components/site/chrome";
import { OrderCard } from "@/components/site/order-card";
import { getAccount } from "@/lib/account";
import { getAccountOrders } from "@/lib/account-orders";
import type { SearchProps } from "@/lib/page-types";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { firstParam, formatMoney } from "@/lib/utils";
import { normalizeStatus, orderCode, statusLabel } from "@/lib/order-tracking";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({ searchParams }: SearchProps) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account");

  const placed = firstParam((await searchParams).placed) === "1";
  const orders = await getAccountOrders(account.id, account.email);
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

  return (
    <div>
      <ClearCart when={placed} />

      {placed ? (
        <p className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Order placed. Tracking is live below — packing starts right after payment.
        </p>
      ) : null}

      {spotlight ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#f3eee4]">
              Order {orderCode(spotlight.id)} · {statusLabel(spotlight.status)}
            </p>
            <p className="mt-0.5 text-xs leading-5 text-[#c4b8a4]">{spotlightMessage}</p>
          </div>
          <Link
            href={`/account/orders/${spotlight.id}`}
            className="inline-flex shrink-0 rounded-full bg-[#e8d48a] px-4 py-2 text-xs font-semibold text-[#14110e]"
          >
            Track order →
          </Link>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Orders", String(orders.length)],
          ["In progress", String(active.length)],
          ["Total spent", formatMoney(spent)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9a9080]">{label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#f3eee4]">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-[#f3eee4]">Shipping profile</p>
          <p className="mt-2 text-sm text-[#9a9080]">{account.phone || "No phone saved"}</p>
          <p className="mt-1 text-sm leading-6 text-[#9a9080]">{account.address || "No address saved"}</p>
          <Link href="/account/profile" className="mt-3 inline-flex text-sm font-semibold text-[#e8d48a] underline underline-offset-4">
            Edit profile
          </Link>
        </div>
        <div className="flex flex-wrap items-end gap-2 sm:justify-end">
          <Link href="/account/orders" className={storeButtonClass}>
            All orders
          </Link>
          <Link href="/puzzles" className={storeGhostClass}>
            Continue shopping
          </Link>
        </div>
      </div>

      <section className="mt-8 sm:mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold tracking-tight text-[#f3eee4] sm:text-2xl">Order tracking</h2>
            <p className="mt-2 text-sm leading-6 text-[#9a9080]">Status updates for every order on this account.</p>
          </div>
          {active[0] ? (
            <p className="text-xs font-medium text-[#7d766a]">Latest: {statusLabel(active[0].status)}</p>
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
        {orders.length > 5 ? (
          <Link href="/account/orders" className="mt-4 inline-flex text-sm font-semibold text-[#e8d48a] underline underline-offset-4">
            View all {orders.length} orders →
          </Link>
        ) : null}
      </section>

      {delivered.length ? (
        <p className="mt-8 text-sm text-[#9a9080]">
          {delivered.length} delivered order{delivered.length === 1 ? "" : "s"} in your history.
        </p>
      ) : null}
    </div>
  );
}
