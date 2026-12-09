import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Packing slip" };

export default async function PackingSlipPage({ params }: IdProps) {
  const { id } = await params;
  const [order, setting] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id }, include: { items: true } }),
    prisma.setting.findUnique({ where: { id: "site" }, select: { siteName: true } }),
  ]);
  if (!order) notFound();

  const storeName = setting?.siteName?.trim() || "A3 IQ Puzzles";
  const subtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

  return (
    <div className="mx-auto max-w-3xl bg-white px-6 py-8 text-neutral-950 print:px-0 print:py-0">
      <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Packing slip</p>
          <h1 className="mt-2 text-2xl font-semibold">{storeName}</h1>
          <p className="mt-1 text-sm text-neutral-600">Order {orderCode(order.id)} · {statusLabel(order.status)}</p>
        </div>
        <div className="text-right text-sm text-neutral-600">
          <p>{formatDate(order.createdAt)}</p>
          <PrintButton />
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Ship to</h2>
          <p className="mt-2 text-sm leading-6">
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
            <br />
            {order.phone}
            <br />
            {order.email}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Shipment</h2>
          <p className="mt-2 text-sm leading-6">
            Carrier: {order.carrier || "—"}
            <br />
            Tracking: {order.trackingCode || "—"}
            {order.adminNote ? (
              <>
                <br />
                Note: {order.adminNote}
              </>
            ) : null}
          </p>
        </div>
      </div>

      <table className="mt-8 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
            <th className="py-2 pr-3">Item</th>
            <th className="py-2 pr-3">Qty</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="border-b border-neutral-100">
              <td className="py-3 pr-3">{item.title}</td>
              <td className="py-3 pr-3">{item.quantity}</td>
              <td className="py-3 text-right">{formatMoney(item.priceCents * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto w-full max-w-xs space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Subtotal</dt>
          <dd>{formatMoney(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Shipping</dt>
          <dd>{formatMoney(order.shippingCents)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-neutral-200 pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatMoney(order.totalCents)}</dd>
        </div>
      </dl>
    </div>
  );
}
