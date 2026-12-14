import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyNote, PageHeader } from "@/components/site/chrome";
import { OrderCard } from "@/components/site/order-card";
import { getAccount } from "@/lib/account";
import { getAccountOrders } from "@/lib/account-orders";
import type { SearchProps } from "@/lib/page-types";
import { storeChipActiveClass, storeChipClass } from "@/lib/styles";
import { cn, firstParam } from "@/lib/utils";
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
      <PageHeader title="Your orders" text="Filter by status and open any order for full tracking details." />

      <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {filters.map(([id, label]) => (
          <Link
            key={id}
            href={id === "all" ? "/account/orders" : `/account/orders?status=${id}`}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition", filter === id ? storeChipActiveClass : storeChipClass)}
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
        <div className="mt-8">
          <EmptyNote href={filter === "all" ? "/puzzles" : "/account/orders"} action={filter === "all" ? "Browse puzzles" : "View all orders"}>
            No orders in “{filters.find(([id]) => id === filter)?.[1] || statusLabel(filter)}”.
          </EmptyNote>
        </div>
      )}
    </div>
  );
}