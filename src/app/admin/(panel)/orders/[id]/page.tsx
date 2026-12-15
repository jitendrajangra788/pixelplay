import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderNoteForm, OrderTrackingForm, RestockOrderButton } from "@/components/admin/order-fulfillment-forms";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { AdminFormCard } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { markOrderAlertsRead } from "@/lib/admin-notifications";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { orderCode, orderTimeline, paymentLabel, statusLabel, statusTone } from "@/lib/order-tracking";
import { buttonClass } from "@/lib/styles";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Order detail" };

export default async function AdminOrderDetailPage({ params }: IdProps) {
  const { id } = await params;
  const order = await prisma.shopOrder.findUnique({
    where: { id },
    include: { items: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!order) notFound();
  await markOrderAlertsRead(order.id);

  const timeline = orderTimeline(order);
  const subtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

  return (
    <>
      <AdminHeader
        title={`Order ${orderCode(order.id)}`}
        description={`${statusLabel(order.status)} · ${formatDate(order.createdAt)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/orders" className="inline-flex items-center rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400">
              ← Orders
            </Link>
            <Link href={`/admin/orders/${order.id}/slip`} className={buttonClass} target="_blank">
              Print slip
            </Link>
          </div>
        }
      />

      {order.user ? (
        <p className="mb-3 text-xs text-neutral-500">
          Customer:{" "}
          <Link href={`/admin/customers/${order.user.id}`} className="font-medium text-[#9a7b1f] hover:underline">
            {order.user.name || order.user.email}
          </Link>
        </p>
      ) : (
        <p className="mb-3 text-xs text-neutral-500">Guest checkout</p>
      )}

      <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-3">
          <AdminFormCard title="Fulfillment">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusTone(order.status)}`}>
                {statusLabel(order.status)}
              </span>
              <p className="text-[11px] text-neutral-500">
                {order.autoProgress ? "Demo auto-progress on" : "Manual fulfillment"}
              </p>
            </div>
            <OrderStatusForm orderId={order.id} status={order.status} showRestock />
            {order.status === "cancelled" ? <RestockOrderButton orderId={order.id} restocked={order.restocked} /> : null}
          </AdminFormCard>

          <AdminFormCard title="Line items">
            <ul className="divide-y divide-neutral-100">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <div>
                    <p className="text-neutral-900">{item.title}</p>
                    <p className="text-[11px] text-neutral-500">Qty {item.quantity}</p>
                  </div>
                  <p className="tabular-nums text-neutral-900">{formatMoney(item.priceCents * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-neutral-100 pt-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
              </div>
              {order.discountCents > 0 || order.promoCode ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-neutral-500">Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                  <dd className="tabular-nums text-emerald-700">−{formatMoney(order.discountCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Shipping</dt>
                <dd className="tabular-nums">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
              </div>
              <div className="flex justify-between gap-3 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatMoney(order.totalCents)}</dd>
              </div>
            </dl>
          </AdminFormCard>

          <AdminFormCard title="Timeline">
            <ol className="space-y-2.5">
              {timeline.map((step) => (
                <li key={step.id} className="flex gap-2.5 text-sm">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      step.state === "done" ? "bg-emerald-500" : step.state === "current" ? "bg-sky-500" : "bg-neutral-300"
                    }`}
                  />
                  <div>
                    <p className="text-neutral-900">{step.label}</p>
                    <p className="text-[11px] text-neutral-500">{step.detail}</p>
                    {step.at ? <p className="text-[10px] text-neutral-400">{formatDate(step.at)}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </AdminFormCard>
        </div>

        <div className="grid gap-3">
          <AdminFormCard title="Customer & shipping">
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-[11px] text-neutral-500">Email</dt>
                <dd className="text-neutral-900">{order.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Ship to</dt>
                <dd className="text-neutral-900">
                  {order.shippingName}
                  <br />
                  {order.address1}
                  {order.address2 ? (
                    <>
                      <br />
                      {order.address2}
                    </>
                  ) : null}
                  <br />
                  {order.city}, {order.region} {order.postalCode}
                  <br />
                  {order.country}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Phone</dt>
                <dd>{order.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Payment</dt>
                <dd>{order.status === "pending" ? "Awaiting payment" : paymentLabel(order)}</dd>
              </div>
              {order.customerNote ? (
                <div>
                  <dt className="text-[11px] text-neutral-500">Customer note</dt>
                  <dd className="whitespace-pre-line">{order.customerNote}</dd>
                </div>
              ) : null}
            </dl>
          </AdminFormCard>

          <AdminFormCard title="Tracking">
            <OrderTrackingForm
              orderId={order.id}
              trackingCode={order.trackingCode}
              carrier={order.carrier}
              trackingUrl={order.trackingUrl}
            />
          </AdminFormCard>

          <AdminFormCard title="Internal note">
            <OrderNoteForm orderId={order.id} adminNote={order.adminNote} />
          </AdminFormCard>
        </div>
      </div>
    </>
  );
}
