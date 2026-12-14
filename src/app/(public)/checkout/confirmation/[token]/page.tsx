import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { ClearCart } from "@/components/site/clear-cart";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { OrderSuccessChime } from "@/components/site/order-success-chime";
import { prisma } from "@/lib/db";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmed" };

type Props = { params: Promise<{ token: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { token } = await params;
  const order = await prisma.shopOrder.findUnique({ where: { accessToken: token }, include: { items: true } });
  // Keep receipt available after packing/shipped/delivered — only unpaid/cancelled are invalid.
  if (!order || order.status === "pending" || order.status === "cancelled") notFound();

  const methodLabel =
    order.paymentMethod === "upi"
      ? "UPI"
      : order.paymentMethod === "netbanking"
        ? "Netbanking"
        : order.paymentMethod === "wallet"
          ? "Wallet"
          : "Card";

  const firstName = order.shippingName.split(" ")[0];
  const subtotal = order.totalCents - order.shippingCents + order.discountCents;

  return (
    <PageShell narrow>
      <OrderSuccessChime orderId={order.id} />
      <ClearCart when />
      <CheckoutSteps current="done" />
      <PageHeader
        className="mt-8"
        eyebrow="Thank you"
        title={`We received your order, ${firstName}`}
        text={`${methodLabel} via ${order.paymentBrand}${
          order.paymentLast4 && !["NB01", "WALL"].includes(order.paymentLast4) ? ` · ${order.paymentLast4}` : ""
        } — ${formatMoney(order.totalCents)} paid. Your receipt is saved with this order.`}
      />
      <SurfaceCard className="mt-8 p-5 sm:p-6">
        <p className="text-sm font-semibold text-[#f3eee4]">Order {order.id.slice(-8).toUpperCase()}</p>
        <ul className="mt-4 space-y-2 text-sm text-[#b7aea0]">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span className="min-w-0">
                {item.quantity} × {item.title}
              </span>
              <span className="shrink-0">{formatMoney(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-[#d4af37]/15 pt-4 text-sm">
          <div className="flex justify-between text-[#9a9080]">
            <dt>Subtotal</dt>
            <dd>{formatMoney(subtotal)}</dd>
          </div>
          {order.discountCents > 0 ? (
            <div className="flex justify-between text-emerald-400">
              <dt>Discount</dt>
              <dd>−{formatMoney(order.discountCents)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between text-[#9a9080]">
            <dt>Shipping</dt>
            <dd>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
          </div>
          <div className="flex justify-between font-semibold text-[#f3eee4]">
            <dt>Total paid</dt>
            <dd>{formatMoney(order.totalCents)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm leading-6 text-[#9a9080]">
          Ships to {order.address1}, {order.city}, {order.region} {order.postalCode}
        </p>
      </SurfaceCard>
      <div className="mt-6 flex flex-wrap gap-3">
        {order.userId ? (
          <Link href={`/account/orders/${order.id}`} className={storeButtonClass}>
            Track this order
          </Link>
        ) : (
          <Link href={`/account/login?next=${encodeURIComponent(`/account/orders/${order.id}`)}`} className={storeButtonClass}>
            Log in to track order
          </Link>
        )}
        <Link href="/puzzles" className={storeGhostClass}>
          Keep shopping
        </Link>
        {order.userId ? (
          <Link href="/account" className={storeGhostClass}>
            Account overview
          </Link>
        ) : null}
      </div>
    </PageShell>
  );
}