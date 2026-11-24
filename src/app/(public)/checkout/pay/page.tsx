import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { PaymentForm } from "@/components/site/payment-form";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment" };

export default async function PayPage() {
  const orderId = (await cookies()).get(CHECKOUT_COOKIE)?.value;
  if (!orderId) redirect("/checkout");
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) redirect("/checkout");
  if (order.status === "paid") redirect(`/checkout/confirmation/${order.accessToken}`);
  const subtotal = order.totalCents - order.shippingCents;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <CheckoutSteps current="payment" />
        <h1 className="mt-6 font-display text-4xl font-semibold text-[#172044]">Payment</h1>
        <p className="mt-2 text-sm text-[#5d6b88]">Paying as {order.shippingName}. The charge is {formatMoney(order.totalCents)}.</p>
        <div className="mt-6">
          <PaymentForm orderId={order.id} totalLabel={formatMoney(order.totalCents)} />
        </div>
      </div>
      <aside className="h-fit rounded-3xl border border-[#e7e9f2] bg-white p-5">
        <h2 className="font-display text-2xl font-semibold text-[#172044]">Deliver to</h2>
        <p className="mt-3 text-sm leading-6 text-[#5d6b88]">
          {order.shippingName}<br />
          {order.address1}{order.address2 ? `, ${order.address2}` : ""}<br />
          {order.city}, {order.region} {order.postalCode}<br />
          {order.country}
        </p>
        <ul className="mt-5 space-y-2 border-t border-[#eef0f6] pt-4 text-sm text-[#5d6b88]">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>{item.quantity} × {item.title}</span>
              <span>{formatMoney(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-[#5d6b88]"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
          <div className="flex justify-between text-[#5d6b88]"><dt>Shipping</dt><dd>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd></div>
          <div className="flex justify-between font-semibold text-[#172044]"><dt>Total</dt><dd>{formatMoney(order.totalCents)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
