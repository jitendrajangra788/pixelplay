import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderNoteForm, OrderTrackingForm, RestockOrderButton } from "@/components/admin/order-fulfillment-forms";
import { OrderStatusForm } from "@/components/admin/order-status-form";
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
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/admin/orders" className="text-sm text-[#9a7b1f]">
          ← All orders
        </Link>
        <Link href={`/admin/orders/${order.id}/slip`} className={buttonClass} target="_blank">
          Print packing slip
        </Link>
        {order.user ? (
          <Link href={`/admin/customers/${order.user.id}`} className="text-sm text-[#9a7b1f]">
            Customer: {order.user.name || order.user.email}
          </Link>
        ) : (
          <span className="text-sm text-muted">Guest checkout</span>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-neutral-950">Fulfillment</h2>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(order.status)}`}>
                {statusLabel(order.status)}
              </span>
            </div>
            <OrderStatusForm orderId={order.id} status={order.status} showRestock />
            {!order.autoProgress ? (
              <p className="mt-3 text-xs text-muted">Manual fulfillment — demo auto-progress is off for this order.</p>
            ) : (
              <p className="mt-3 text-xs text-muted">Demo auto-progress is still enabled until you update this order.</p>
            )}
            {order.status === "cancelled" ? (
              <div className="mt-4 border-t border-neutral-200 pt-4">
                <RestockOrderButton orderId={order.id} restocked={order.restocked} />
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Line items</h2>
            <ul className="mt-4 divide-y divide-neutral-200">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="text-neutral-900">{item.title}</p>
                    <p className="mt-1 text-muted">Qty {item.quantity}</p>
                  </div>
                  <p className="text-neutral-900">{formatMoney(item.priceCents * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-neutral-900">{formatMoney(subtotal)}</dd>
              </div>
              {order.discountCents > 0 || order.promoCode ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                  <dd className="text-emerald-300">−{formatMoney(order.discountCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Shipping</dt>
                <dd className="text-neutral-900">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
              </div>
              <div className="flex justify-between gap-3 text-base font-semibold">
                <dt className="font-medium text-neutral-950">Total</dt>
                <dd className="text-neutral-900">{formatMoney(order.totalCents)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Timeline</h2>
            <ol className="mt-4 space-y-3">
              {timeline.map((step) => (
                <li key={step.id} className="flex gap-3 text-sm">
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                      step.state === "done" ? "bg-emerald-400" : step.state === "current" ? "bg-sky-400" : "bg-white/20"
                    }`}
                  />
                  <div>
                    <p className="text-neutral-900">{step.label}</p>
                    <p className="text-muted">{step.detail}</p>
                    {step.at ? <p className="mt-1 text-xs text-muted">{formatDate(step.at)}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Customer & shipping</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="text-neutral-900">{order.email}</dd>
              </div>
              <div>
                <dt className="text-muted">Ship to</dt>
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
                <dt className="text-muted">Phone</dt>
                <dd className="text-neutral-900">{order.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Payment</dt>
                <dd className="text-neutral-900">{order.status === "pending" ? "Awaiting payment" : paymentLabel(order)}</dd>
              </div>
              {order.customerNote ? (
                <div>
                  <dt className="text-muted">Customer note</dt>
                  <dd className="whitespace-pre-line text-neutral-900">{order.customerNote}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Shipping tracking</h2>
            <div className="mt-4">
              <OrderTrackingForm
                orderId={order.id}
                trackingCode={order.trackingCode}
                carrier={order.carrier}
                trackingUrl={order.trackingUrl}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Internal note</h2>
            <div className="mt-4">
              <OrderNoteForm orderId={order.id} adminNote={order.adminNote} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
