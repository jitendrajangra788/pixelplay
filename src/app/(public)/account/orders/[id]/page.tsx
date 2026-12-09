import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderTracker } from "@/components/site/order-tracker";
import { getAccount } from "@/lib/account";
import { getAccountOrder } from "@/lib/account-orders";
import { formatDate, formatMoney } from "@/lib/utils";
import { orderCode, paymentLabel, statusLabel, statusTone } from "@/lib/order-tracking";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${orderCode(id)}` };
}

export default async function AccountOrderDetailPage({ params }: Props) {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account/orders");

  const { id } = await params;
  const order = await getAccountOrder(account.id, account.email, id);
  if (!order) notFound();

  const subtotal = order.totalCents - order.shippingCents + order.discountCents;

  return (
    <div>
      <Link href="/account/orders" className="text-sm font-medium text-neutral-500 hover:text-black">
        ← All orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-black">Order {orderCode(order.id)}</h2>
          <p className="mt-2 text-sm text-neutral-500">Placed {formatDate(order.createdAt)}</p>
        </div>
        <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${statusTone(order.status)}`}>
          {statusLabel(order.status)}
        </span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h3 className="text-lg font-semibold text-black">Live tracking</h3>
          <p className="mt-1 text-sm text-neutral-500">Status updates as your puzzle moves from payment to delivery.</p>
          <div className="mt-6">
            <OrderTracker order={order} />
          </div>
          {order.trackingCode || order.carrier || order.trackingUrl ? (
            <div className="mt-4 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-black">
              {order.carrier ? <p className="font-medium">{order.carrier}</p> : null}
              {order.trackingCode ? <p className="mt-1 font-medium">Tracking ID: {order.trackingCode}</p> : null}
              {order.trackingUrl ? (
                <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold underline">
                  Track shipment
                </a>
              ) : null}
            </div>
          ) : null}
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h3 className="text-lg font-semibold text-black">Items</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-neutral-700">
                  <span>
                    {item.quantity} × {item.title}
                  </span>
                  <span className="font-medium text-black">{formatMoney(item.priceCents * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm">
              <div className="flex justify-between text-neutral-500">
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
              {order.discountCents > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                  <dd>−{formatMoney(order.discountCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-neutral-500">
                <dt>Shipping</dt>
                <dd>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
              </div>
              <div className="flex justify-between font-semibold text-black">
                <dt>Total</dt>
                <dd>{formatMoney(order.totalCents)}</dd>
              </div>
            </dl>
            {order.status !== "pending" ? <p className="mt-3 text-xs text-neutral-500">{paymentLabel(order)}</p> : null}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h3 className="text-lg font-semibold text-black">Delivery address</h3>
            <p className="mt-3 text-sm leading-6 text-neutral-600">
              {order.shippingName}
              <br />
              {order.address1}
              {order.address2 ? `, ${order.address2}` : ""}
              <br />
              {order.city}, {order.region} {order.postalCode}
              <br />
              {order.country}
              <br />
              {order.phone}
              <br />
              {order.email}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
