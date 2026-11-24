import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClearCart } from "@/components/site/clear-cart";
import { getAccount } from "@/lib/account";
import { logoutAccount } from "@/lib/actions/account";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { storeGhostClass } from "@/lib/styles";
import { firstParam, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({ searchParams }: SearchProps) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account");
  const placed = firstParam((await searchParams).placed) === "1";
  const orders = await prisma.shopOrder.findMany({
    where: { userId: account.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <ClearCart when={placed} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold text-[#172044]">Hello, {account.name}</h1>
          <p className="mt-2 text-sm text-[#5d6b88]">{account.email}</p>
        </div>
        <form action={logoutAccount}>
          <button className={storeGhostClass}>Log out</button>
        </form>
      </div>
      {placed ? <p className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Your order is placed. The cart has been cleared.</p> : null}
      <h2 className="mt-10 font-display text-2xl font-semibold text-[#172044]">Orders</h2>
      {orders.length ? (
        <ul className="mt-4 space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-[#e7e9f2] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#172044]">{formatDate(order.createdAt)} · {order.status === "paid" ? `Paid with ${order.paymentBrand || "card"}` : "Awaiting payment"}</p>
                <p className="text-sm font-semibold text-[#172044]">{formatMoney(order.totalCents)}</p>
              </div>
              {order.city ? <p className="mt-1 text-xs text-[#6b7694]">Ships to {order.city}, {order.region}</p> : null}
              <ul className="mt-2 space-y-1 text-sm text-[#5d6b88]">
                {order.items.map((item) => (
                  <li key={item.id}>{item.quantity} × {item.title} · {formatMoney(item.priceCents)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-[#5d6b88]">
          No orders yet. <Link href="/puzzles" className="font-semibold text-[#5125D5]">Browse puzzles</Link>
        </p>
      )}
    </div>
  );
}
