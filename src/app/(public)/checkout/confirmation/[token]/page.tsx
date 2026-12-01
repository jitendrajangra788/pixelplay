import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { ClearCart } from "@/components/site/clear-cart";
import { prisma } from "@/lib/db";
import { storeButtonClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmed" };

type Props = { params: Promise<{ token: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { token } = await params;
  const order = await prisma.shopOrder.findUnique({ where: { accessToken: token }, include: { items: true } });
  if (!order || order.status !== "paid") notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <ClearCart when />
      <CheckoutSteps current="done" />
      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-[#9a7428]">Payment received</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#172044]">Thank you, {order.shippingName.split(" ")[0]}</h1>
      <p className="mt-3 text-[#5d6b88]">
        {order.paymentBrand} ending {order.paymentLast4} paid {formatMoney(order.totalCents)}. The receipt is saved with this order.
      </p>
      <div className="mt-8 rounded-3xl border border-[#e7e9f2] bg-white p-5">
        <p className="text-sm font-semibold text-[#172044]">Order {order.id.slice(-8).toUpperCase()}</p>
        <ul className="mt-4 space-y-2 text-sm text-[#5d6b88]">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>{item.quantity} × {item.title}</span>
              <span>{formatMoney(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-[#eef0f6] pt-4 text-sm leading-6 text-[#5d6b88]">
          Ships to {order.address1}, {order.city}, {order.region} {order.postalCode}
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/puzzles" className={storeButtonClass}>Keep shopping</Link>
        {order.userId ? <Link href="/account" className="inline-flex items-center rounded-full border border-[#e4e7f2] bg-white px-5 py-2.5 text-sm font-semibold text-[#172044]">View account</Link> : null}
      </div>
    </div>
  );
}
