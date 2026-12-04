import type { Metadata } from "next";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { orderCode, paymentLabel, statusLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const orders = await prisma.shopOrder.findMany({ include: { items: true }, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <>
      <AdminHeader
        title="Orders"
        description="Update fulfillment status so customers see live tracking in their account."
      />
      <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {orders.map((order) => (
          <li key={order.id} className="px-4 py-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="font-medium text-white">
                  {orderCode(order.id)} · {order.shippingName || order.email}
                </p>
                <p className="mt-1 text-muted">{order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}</p>
                <p className="mt-1 text-xs text-muted">
                  {order.email} · {order.city}, {order.region}
                  {order.trackingCode ? ` · ${order.trackingCode}` : ""}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-white">{formatMoney(order.totalCents)}</p>
                <p className="mt-1 text-muted">
                  {statusLabel(order.status)}
                  {order.status !== "pending" ? ` · ${paymentLabel(order)}` : ""} · {formatDate(order.createdAt)}
                </p>
              </div>
            </div>
            <OrderStatusForm orderId={order.id} status={order.status} />
          </li>
        ))}
      </ul>
      {orders.length ? null : <p className="mt-4 text-sm text-muted">No orders yet.</p>}
    </>
  );
}
