import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Packing slip" };

/** Direct public path — Next/Image often fails in print preview. */
const LOGO_SRC = "/brand/a3-iq-puzzles.webp";

export default async function PackingSlipPage({ params }: IdProps) {
  const { id } = await params;
  const [order, setting] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id }, include: { items: true } }),
    prisma.setting.findUnique({
      where: { id: "site" },
      select: {
        siteName: true,
        contactEmail: true,
        contactPhone: true,
        contactAddress: true,
        instagram: true,
        facebook: true,
        tagline: true,
      },
    }),
  ]);
  if (!order) notFound();

  const storeName = setting?.siteName?.trim() || "A3 IQ Puzzle";
  const subtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const discount = order.discountCents || 0;
  const bundleDiscount = order.bundleDiscountCents || 0;

  return (
    <div className="min-h-screen bg-neutral-100 px-3 py-6 print:min-h-0 print:bg-white print:p-0 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      <div className="mx-auto max-w-[800px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_8px_30px_-18px_rgba(15,23,42,0.35)] print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        {/* Brand bar — plain <img> so print shows the full seal */}
        <div className="flex items-center justify-between gap-4 border-b-4 border-[#c9a227] bg-[#0f0e0c] px-5 py-4 text-[#f3eee4] sm:px-8 sm:py-5 print:px-6">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <span className="relative flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#12100c] ring-2 ring-[#c9a227] sm:h-[5.25rem] sm:w-[5.25rem] print:h-[4.75rem] print:w-[4.75rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={LOGO_SRC}
                alt={storeName}
                width={760}
                height={740}
                className="h-full w-full object-contain object-center"
                decoding="sync"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight sm:text-xl">
                {storeName}
              </p>
              <p className="truncate text-[11px] text-[#c9a227]/90">
                {setting?.tagline?.trim() || "Challenge · Solve · Evolve"}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227]">Packing slip</p>
            <p className="mt-1 text-xs text-[#b7aea0]">{formatDate(order.createdAt)}</p>
            <div className="mt-2 print:hidden">
              <PrintButton />
            </div>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-8 sm:py-6 print:px-6">
          {/* Meta strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-[#faf9f6] px-3.5 py-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Order</p>
              <p className="mt-0.5 font-semibold tabular-nums text-neutral-950">{orderCode(order.id)}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Status</p>
              <p className="mt-0.5 font-semibold text-neutral-950">{statusLabel(order.status)}</p>
            </div>
            {order.promoCode ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Promo</p>
                <p className="mt-0.5 font-semibold text-neutral-950">{order.promoCode}</p>
              </div>
            ) : null}
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Items</p>
              <p className="mt-0.5 font-semibold tabular-nums text-neutral-950">
                {order.items.reduce((n, item) => n + item.quantity, 0)}
              </p>
            </div>
          </div>

          {/* Addresses */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <section className="rounded-lg border border-neutral-200 p-3.5">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8f7320]">From / pickup</h2>
              <p className="mt-2 text-sm font-semibold text-neutral-950">{storeName}</p>
              {setting?.contactAddress ? (
                <p className="mt-1 text-xs leading-5 text-neutral-600">{setting.contactAddress}</p>
              ) : null}
              <p className="mt-2 space-y-0.5 text-xs text-neutral-700">
                {setting?.contactPhone ? <span className="block">Phone: {setting.contactPhone}</span> : null}
                {setting?.contactEmail ? <span className="block">Email: {setting.contactEmail}</span> : null}
              </p>
            </section>

            <section className="rounded-lg border border-neutral-200 p-3.5">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8f7320]">Ship to</h2>
              <p className="mt-2 text-sm font-semibold text-neutral-950">{order.shippingName}</p>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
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
              </p>
              <p className="mt-2 space-y-0.5 text-xs text-neutral-700">
                {order.phone ? <span className="block">Phone: {order.phone}</span> : null}
                <span className="block">Email: {order.email}</span>
              </p>
            </section>
          </div>

          {/* Shipment */}
          <section className="mt-4 rounded-lg border border-dashed border-neutral-300 bg-[#faf9f6] px-3.5 py-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Shipment</h2>
            <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
              <p>
                <span className="text-neutral-500">Carrier:</span>{" "}
                <span className="font-medium text-neutral-900">{order.carrier || "—"}</span>
              </p>
              <p>
                <span className="text-neutral-500">Tracking:</span>{" "}
                <span className="font-medium tabular-nums text-neutral-900">{order.trackingCode || "—"}</span>
              </p>
              <p>
                <span className="text-neutral-500">Packed for:</span>{" "}
                <span className="font-medium text-neutral-900">{order.shippingName}</span>
              </p>
            </div>
            {order.adminNote ? (
              <p className="mt-2 border-t border-neutral-200 pt-2 text-xs text-neutral-600">
                <span className="font-semibold text-neutral-800">Internal note:</span> {order.adminNote}
              </p>
            ) : null}
            {order.customerNote ? (
              <p className="mt-1 text-xs text-neutral-600">
                <span className="font-semibold text-neutral-800">Customer note:</span> {order.customerNote}
              </p>
            ) : null}
          </section>

          {/* Line items */}
          <table className="mt-5 w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#0f0e0c] text-[10px] uppercase tracking-[0.14em] text-[#e8d48a]">
                <th className="rounded-tl-md px-3 py-2.5 font-semibold">Item</th>
                <th className="px-3 py-2.5 text-center font-semibold">Qty</th>
                <th className="rounded-tr-md px-3 py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={item.id} className={index % 2 === 0 ? "bg-white" : "bg-[#faf9f6]"}>
                  <td className="border-b border-neutral-100 px-3 py-3 font-medium text-neutral-900">{item.title}</td>
                  <td className="border-b border-neutral-100 px-3 py-3 text-center tabular-nums text-neutral-700">
                    {item.quantity}
                  </td>
                  <td className="border-b border-neutral-100 px-3 py-3 text-right tabular-nums text-neutral-900">
                    {formatMoney(item.priceCents * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mt-4 flex justify-end">
            <dl className="w-full max-w-xs space-y-1.5 rounded-lg border border-neutral-200 bg-[#faf9f6] px-4 py-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
              </div>
              {bundleDiscount > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Bundle discount</dt>
                  <dd className="tabular-nums text-emerald-700">−{formatMoney(bundleDiscount)}</dd>
                </div>
              ) : null}
              {discount > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Discount</dt>
                  <dd className="tabular-nums text-emerald-700">−{formatMoney(discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Shipping</dt>
                <dd className="tabular-nums">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-[#c9a227]/40 pt-2 text-base font-bold text-neutral-950">
                <dt>Total paid</dt>
                <dd className="tabular-nums">{formatMoney(order.totalCents)}</dd>
              </div>
            </dl>
          </div>

          {/* Policy footer */}
          <div className="mt-6 rounded-lg border border-[#c9a227]/35 bg-[#fffbeb]/60 px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8f7320]">Important · {storeName}</p>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-neutral-700">
              <li>
                <strong className="font-semibold text-neutral-900">No returns / refunds.</strong> Eligible issues are resolved by{" "}
                <strong className="font-semibold text-neutral-900">exchange only</strong> (damaged, incomplete, or wrong item) —
                contact us within 7 days of delivery with order number and photos.
              </li>
              <li>
                <strong className="font-semibold text-neutral-900">No cash / COD.</strong> Online payment only. This slip confirms
                packing for a paid order.
              </li>
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-neutral-200 pt-4">
            <div className="text-[11px] leading-5 text-neutral-500">
              {setting?.contactEmail ? <p>{setting.contactEmail}</p> : null}
              {setting?.contactPhone ? <p>{setting.contactPhone}</p> : null}
              {setting?.instagram ? <p className="truncate">Instagram: {setting.instagram.replace(/^https?:\/\//, "")}</p> : null}
            </div>
            <div className="text-right">
              <div className="mb-8 h-10 w-40 border-b border-neutral-400" />
              <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">Authorized / packed by</p>
            </div>
          </div>

          <p className="mt-4 text-center text-[10px] text-neutral-400">
            Thank you for shopping with {storeName}. Please verify contents before sealing the carton.
          </p>
        </div>
      </div>
    </div>
  );
}
