import { orderCode, paymentLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";

export type InvoiceOrder = {
  id: string;
  email: string;
  shippingName: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  shippingCents: number;
  discountCents: number;
  bundleDiscountCents: number;
  promoCode: string;
  totalCents: number;
  paymentMethod: string;
  paymentBrand: string;
  paymentLast4: string;
  razorpayPaymentId: string;
  trackingCode: string;
  carrier: string;
  paidAt: Date | null;
  createdAt: Date;
  items: { title: string; quantity: number; priceCents: number }[];
};

export function OrderInvoice({
  order,
  siteName,
}: {
  order: InvoiceOrder;
  siteName: string;
}) {
  const subtotal = order.totalCents - order.shippingCents + order.discountCents + order.bundleDiscountCents;
  const invoiceDate = order.paidAt ?? order.createdAt;
  const code = orderCode(order.id);

  return (
    <div className="mx-auto w-full max-w-3xl bg-white p-4 text-neutral-900 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.5)] sm:p-10 print:p-0 print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-neutral-900 pb-6">
        <div>
          <p className="font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight">{siteName}</p>
          <p className="mt-1 text-sm text-neutral-500">Premium wooden IQ puzzles · Jaipur studio, ships across India</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Invoice</p>
          <p className="mt-1 text-lg font-bold">#{code}</p>
          <p className="text-sm text-neutral-500">{formatDate(invoiceDate)}</p>
        </div>
      </div>

      <div className="grid gap-6 py-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">Billed to</p>
          <p className="mt-2 text-sm font-semibold">{order.shippingName || "Customer"}</p>
          <p className="mt-1 text-sm leading-6 text-neutral-600">
            {order.address1}
            {order.address2 ? `, ${order.address2}` : ""}
            <br />
            {order.city}, {order.region} {order.postalCode}
            <br />
            {order.country}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">Payment</p>
          <p className="mt-2 text-sm font-semibold">{paymentLabel(order)}</p>
          {order.razorpayPaymentId ? (
            <p className="mt-1 text-xs text-neutral-500">Razorpay Payment ID: {order.razorpayPaymentId}</p>
          ) : null}
          <p className="mt-1 text-sm text-neutral-600">{order.email}</p>
          {order.phone ? <p className="text-sm text-neutral-600">{order.phone}</p> : null}
          {order.trackingCode ? (
            <p className="mt-2 text-sm text-neutral-600">
              {order.carrier ? `${order.carrier} · ` : ""}Tracking: {order.trackingCode}
            </p>
          ) : null}
        </div>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="whitespace-nowrap border-y border-neutral-200 text-left text-[11px] uppercase tracking-wide text-neutral-400 sm:text-xs sm:tracking-[0.12em]">
            <th className="py-3 pr-2 font-semibold sm:pr-4">Item</th>
            <th className="px-2 py-3 text-right font-semibold sm:px-4">Qty</th>
            <th className="px-2 py-3 text-right font-semibold sm:px-4">Rate</th>
            <th className="py-3 pl-2 text-right font-semibold sm:pl-4">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => (
            <tr key={index} className="border-b border-neutral-100 align-top">
              <td className="break-words py-3 pr-2 font-medium sm:pr-4">{item.title}</td>
              <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums sm:px-4">{item.quantity}</td>
              <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums sm:px-4">{formatMoney(item.priceCents)}</td>
              <td className="whitespace-nowrap py-3 pl-2 text-right tabular-nums sm:pl-4">{formatMoney(item.priceCents * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-6 w-full max-w-xs space-y-2 text-sm">
        <div className="flex justify-between text-neutral-600">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
        </div>
        {order.bundleDiscountCents > 0 ? (
          <div className="flex justify-between text-emerald-700">
            <dt>Bundle discount</dt>
            <dd className="tabular-nums">−{formatMoney(order.bundleDiscountCents)}</dd>
          </div>
        ) : null}
        {order.discountCents > 0 ? (
          <div className="flex justify-between text-emerald-700">
            <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
            <dd className="tabular-nums">−{formatMoney(order.discountCents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between text-neutral-600">
          <dt>Shipping</dt>
          <dd className="tabular-nums">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
        </div>
        <div className="flex justify-between border-t-2 border-neutral-900 pt-3 text-base font-bold">
          <dt>Total paid</dt>
          <dd className="tabular-nums">{formatMoney(order.totalCents)}</dd>
        </div>
      </dl>

      <p className="mt-10 border-t border-neutral-200 pt-4 text-xs leading-5 text-neutral-500">
        Online payment only · Exchange only · No cash / COD. Prices are inclusive of all taxes. Thank you for
        shopping with {siteName} — challenge, solve, evolve.
      </p>
    </div>
  );
}
