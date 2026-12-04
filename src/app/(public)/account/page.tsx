import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClearCart } from "@/components/site/clear-cart";
import { OrderCard } from "@/components/site/order-card";
import { getAccount } from "@/lib/account";
import { getAccountOrders } from "@/lib/account-orders";
import { logoutAccount } from "@/lib/actions/account";
import type { SearchProps } from "@/lib/page-types";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { firstParam, formatMoney } from "@/lib/utils";
import { normalizeStatus, statusLabel } from "@/lib/order-tracking";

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

  return (
    <div>
      <ClearCart when={placed} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-500">Track orders, update your profile, and manage shopping from one place.</p>
        <form action={logoutAccount}>
          <button className={storeGhostClass}>Log out</button>
        </form>
      </div>

      {placed ? (
        <p className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Order placed. Tracking is live below — packing starts right after payment.
        </p>
      ) : null}

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ["Orders", String(orders.length)],
          ["In progress", String(active.length)],
          ["Total spent", formatMoney(spent)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-black">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-black">Shipping profile</p>
          <p className="mt-2 text-sm text-neutral-600">{account.phone || "No phone saved"}</p>
          <p className="mt-1 text-sm leading-6 text-neutral-600">{account.address || "No address saved"}</p>
          <Link href="/account/profile" className="mt-3 inline-flex text-sm font-semibold text-black underline underline-offset-4">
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

      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-black">Order tracking</h2>
            <p className="mt-1 text-sm text-neutral-500">Live status for every checkout linked to this account.</p>
          </div>
          {active[0] ? (
            <p className="text-xs font-medium text-neutral-500">Latest: {statusLabel(active[0].status)}</p>
          ) : null}
        </div>
        {orders.length ? (
          <ul className="mt-5 space-y-3">
            {orders.slice(0, 5).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10 text-sm text-neutral-500">
            No orders yet.{" "}
            <Link href="/puzzles" className="font-semibold text-black underline">
              Browse puzzles
            </Link>
          </p>
        )}
        {orders.length > 5 ? (
          <Link href="/account/orders" className="mt-4 inline-flex text-sm font-semibold text-black underline underline-offset-4">
            View all {orders.length} orders →
          </Link>
        ) : null}
      </section>

      {delivered.length ? (
        <p className="mt-8 text-sm text-neutral-500">
          {delivered.length} delivered order{delivered.length === 1 ? "" : "s"} in your history.
        </p>
      ) : null}
    </div>
  );
}
