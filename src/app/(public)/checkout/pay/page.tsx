import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { PaymentForm } from "@/components/site/payment-form";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { getRazorpayConfig } from "@/lib/razorpay";
import { enabledPaymentMethods, getStoreCommerce } from "@/lib/store-config";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment" };

export default async function PayPage() {
  const orderId = (await cookies()).get(CHECKOUT_COOKIE)?.value;
  if (!orderId) redirect("/checkout");
  const [order, commerce, razorpayConfig] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id: orderId }, include: { items: true } }),
    getStoreCommerce(),
    getRazorpayConfig(),
  ]);
  if (!order) redirect("/checkout");
  if (order.status !== "pending") {
    if (order.status === "cancelled") redirect("/cart");
    redirect(`/checkout/confirmation/${order.accessToken}`);
  }
  const subtotal = order.totalCents - order.shippingCents + order.discountCents + order.bundleDiscountCents;
  const methods = enabledPaymentMethods(commerce);
  const razorpay = razorpayConfig.live
    ? { customerName: order.shippingName, email: order.email, phone: order.phone }
    : null;

  return (
    <PageShell>
      <Link href="/checkout" className="text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]">
        ← Back to delivery
      </Link>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div>
          <CheckoutSteps current="payment" />
          <PageHeader
            className="mt-5 sm:mt-6"
            eyebrow="Checkout"
            title="Payment"
            text={`Completing order for ${order.shippingName} via ${commerce.paymentGatewayName}.`}
          />
          <div className="mt-6">
            <PaymentForm
              orderId={order.id}
              totalLabel={formatMoney(order.totalCents)}
              gatewayName={commerce.paymentGatewayName}
              enabledMethods={[...methods]}
              razorpay={razorpay}
            />
          </div>
        </div>
        <SurfaceCard className="h-fit p-5 sm:p-6">
          <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold text-[#f3eee4]">Deliver to</h2>
          <p className="mt-3 text-sm leading-6 text-[#9a9080]">
            {order.shippingName}
            <br />
            {order.address1}
            {order.address2 ? `, ${order.address2}` : ""}
            <br />
            {order.city}, {order.region} {order.postalCode}
            <br />
            {order.country}
          </p>
          <ul className="mt-5 space-y-2 border-t border-[#d4af37]/15 pt-4 text-sm text-[#b7aea0]">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {item.quantity} × {item.title}
                </span>
                <span className="shrink-0">{formatMoney(item.priceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#9a9080]">
              <dt>Subtotal</dt>
              <dd>{formatMoney(subtotal)}</dd>
            </div>
            {order.bundleDiscountCents > 0 ? (
              <div className="flex justify-between text-emerald-400">
                <dt>Bundle discount {commerce.bundleDiscountPercent ? `(${commerce.bundleDiscountPercent}% off ${commerce.bundleMinQty}+ items)` : ""}</dt>
                <dd>−{formatMoney(order.bundleDiscountCents)}</dd>
              </div>
            ) : null}
            {order.discountCents > 0 ? (
              <div className="flex justify-between text-emerald-400">
                <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                <dd>−{formatMoney(order.discountCents)}</dd>
              </div>
            ) : order.promoCode ? (
              <div className="flex justify-between text-emerald-400">
                <dt>Promo</dt>
                <dd>{order.promoCode}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-[#9a9080]">
              <dt>Shipping</dt>
              <dd>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
            </div>
            <div className="flex justify-between font-semibold text-[#f3eee4]">
              <dt>Total</dt>
              <dd>{formatMoney(order.totalCents)}</dd>
            </div>
          </dl>
        </SurfaceCard>
      </div>
    </PageShell>
  );
}