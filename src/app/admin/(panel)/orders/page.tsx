import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const orders = await prisma.shopOrder.findMany({ include: { items: true }, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <>
      <AdminHeader title="Orders" description="Paid checkouts, with the card brand and last four digits only." />
      <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {orders.map((order) => (
          <li key={order.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[1fr_auto]">
            <div>
              <p className="text-white">{order.shippingName || order.email}</p>
              <p className="text-muted">{order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}</p>
            </div>
            <p className="text-muted sm:text-right">
              {formatMoney(order.totalCents)} · {order.status === "paid" ? `${order.paymentBrand} ${order.paymentLast4}` : order.status} · {formatDate(order.createdAt)}
            </p>
          </li>
        ))}
      </ul>
      {orders.length ? null : <p className="mt-4 text-sm text-muted">No orders yet.</p>}
    </>
  );
}
