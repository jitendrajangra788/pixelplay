import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { PaymentForm } from "@/components/site/payment-form";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { enabledPaymentMethods, getStoreCommerce } from "@/lib/store-config";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment" };

export default async function PayPage() {
  const orderId = (await cookies()).get(CHECKOUT_COOKIE)?.value;
  if (!orderId) redirect("/checkout");
  const [order, commerce] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id: orderId }, include: { items: true } }),
    getStoreCommerce(),
  ]);
  if (!order) redirect("/checkout");
  if (order.status === "paid") redirect(`/checkout/confirmation/${order.accessToken}`);
  const subtotal = order.totalCents - order.shippingCents + order.discountCents;
  const methods = enabledPaymentMethods(commerce);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <CheckoutSteps current="payment" />
        <h1 className="mt-5 text-[1.85rem] font-semibold tracking-tight text-black sm:mt-6 sm:text-4xl">Payment gateway</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Paying as {order.shippingName} via {commerce.paymentGatewayName}.
        </p>
        <div className="mt-6">
          <PaymentForm
            orderId={order.id}
            totalLabel={formatMoney(order.totalCents)}
            gatewayName={commerce.paymentGatewayName}
            enabledMethods={[...methods]}
          />
        </div>
        <Link href="/checkout" className="mt-4 inline-block text-sm font-medium text-neutral-500 hover:text-black">
          ← Edit delivery details
        </Link>
      </div>
      <aside className="h-fit rounded-3xl border border-neutral-200 bg-white p-5">
        <h2 className="text-2xl font-semibold tracking-tight text-black">Deliver to</h2>
        <p className="mt-3 text-sm leading-6 text-neutral-600">
          {order.shippingName}
          <br />
          {order.address1}
          {order.address2 ? `, ${order.address2}` : ""}
          <br />
          {order.city}, {order.region} {order.postalCode}
          <br />
          {order.country}
        </p>
        <ul className="mt-5 space-y-2 border-t border-neutral-200 pt-4 text-sm text-neutral-600">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.quantity} × {item.title}
              </span>
              <span>{formatMoney(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-neutral-500">
            <dt>Subtotal</dt>
            <dd>{formatMoney(subtotal)}</dd>
          </div>
          {order.discountCents > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
              <dd>−{formatMoney(order.discountCents)}</dd>
            </div>
          ) : order.promoCode ? (
            <div className="flex justify-between text-emerald-700">
              <dt>Promo</dt>
              <dd>{order.promoCode}</dd>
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
      </aside>
    </div>
  );
}
