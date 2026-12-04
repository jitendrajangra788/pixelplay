import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { ClearCart } from "@/components/site/clear-cart";
import { prisma } from "@/lib/db";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmed" };

type Props = { params: Promise<{ token: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { token } = await params;
  const order = await prisma.shopOrder.findUnique({ where: { accessToken: token }, include: { items: true } });
  if (!order || order.status !== "paid") notFound();

  const methodLabel =
    order.paymentMethod === "upi"
      ? "UPI"
      : order.paymentMethod === "netbanking"
        ? "Netbanking"
        : order.paymentMethod === "wallet"
          ? "Wallet"
          : "Card";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <ClearCart when />
      <CheckoutSteps current="done" />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Payment received</p>
      <h1 className="mt-2 text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">Thank you, {order.shippingName.split(" ")[0]}</h1>
      <p className="mt-3 text-neutral-600">
        {methodLabel} via {order.paymentBrand}
        {order.paymentLast4 && !["NB01", "WALL"].includes(order.paymentLast4) ? ` · ${order.paymentLast4}` : ""} paid{" "}
        {formatMoney(order.totalCents)}. Your receipt is saved with this order.
      </p>
      <div className="mt-8 rounded-3xl border border-neutral-200 bg-white p-5">
        <p className="text-sm font-semibold text-black">Order {order.id.slice(-8).toUpperCase()}</p>
        <ul className="mt-4 space-y-2 text-sm text-neutral-600">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.quantity} × {item.title}
              </span>
              <span>{formatMoney(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-neutral-200 pt-4 text-sm leading-6 text-neutral-600">
          Ships to {order.address1}, {order.city}, {order.region} {order.postalCode}
        </p>
      </div>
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
    </div>
  );
}
