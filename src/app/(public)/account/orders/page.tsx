import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderCard } from "@/components/site/order-card";
import { getAccount } from "@/lib/account";
import { getAccountOrders } from "@/lib/account-orders";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";
import { normalizeStatus, statusLabel } from "@/lib/order-tracking";

export const metadata: Metadata = { title: "Orders" };

const filters = [
  ["all", "All"],
  ["active", "In progress"],
  ["delivered", "Delivered"],
  ["pending", "Awaiting payment"],
] as const;

export default async function AccountOrdersPage({ searchParams }: SearchProps) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account/orders");

  const filter = firstParam((await searchParams).status) || "all";
  const orders = await getAccountOrders(account.id, account.email);
  const filtered = orders.filter((order) => {
    const status = normalizeStatus(order.status);
    if (filter === "active") return !["delivered", "cancelled", "pending"].includes(status);
    if (filter === "delivered") return status === "delivered";
    if (filter === "pending") return status === "pending";
    return true;
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold tracking-tight text-black">Your orders</h2>
      <p className="mt-1 text-sm text-neutral-500">Filter and open any order for full tracking.</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map(([id, label]) => (
          <Link
            key={id}
            href={id === "all" ? "/account/orders" : `/account/orders?status=${id}`}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === id ? "bg-black text-[#fff]" : "border border-neutral-300 bg-white text-neutral-700 hover:border-black"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {filtered.length ? (
        <ul className="mt-6 space-y-3">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10 text-sm text-neutral-500">
          No orders in “{filters.find(([id]) => id === filter)?.[1] || statusLabel(filter)}”.
        </p>
      )}
    </div>
  );
}
