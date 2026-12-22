import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SurfaceCard } from "@/components/site/chrome";
import { OrderTracker } from "@/components/site/order-tracker";
import { ReorderButton } from "@/components/site/reorder-button";
import { WhatsAppIcon } from "@/components/site/whatsapp-float";
import { getAccount } from "@/lib/account";
import { getAccountOrder } from "@/lib/account-orders";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/utils";
import { orderCode, paymentLabel, statusLabel, statusTone } from "@/lib/order-tracking";
import { whatsappLink } from "@/lib/whatsapp";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${orderCode(id)}` };
}

export default async function AccountOrderDetailPage({ params }: Props) {
  const { id } = await params;
  const account = await getAccount();
  if (!account) redirect(`/account/login?next=${encodeURIComponent(`/account/orders/${id}`)}`);

  const order = await getAccountOrder(account.id, account.email, id);
  if (!order) notFound();

  const setting = await prisma.setting.findUnique({ where: { id: "site" }, select: { whatsappNumber: true } });
  const whatsappHref = whatsappLink(
    setting?.whatsappNumber,
    `Hi A3 IQ Puzzle! I need help with my order ${orderCode(order.id)}.`,
  );

  const subtotal = order.totalCents - order.shippingCents + order.discountCents + order.bundleDiscountCents;

  return (
    <div>
      <Link href="/account/orders" className="text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]">
        ← All orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f3eee4] sm:text-3xl [text-wrap:balance]">
            Order {orderCode(order.id)}
          </h2>
          <p className="mt-2 text-sm text-[#9a9080]">Placed {formatDate(order.createdAt)}</p>
        </div>
        <span className={`inline-flex shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${statusTone(order.status)}`}>
          {statusLabel(order.status)}
        </span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <SurfaceCard className="p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-[#f3eee4]">Tracking</h3>
          <p className="mt-1 text-sm text-[#9a9080]">From payment confirmed through delivery.</p>
          <div className="mt-6">
            <OrderTracker order={order} />
          </div>
          {order.trackingCode || order.carrier || order.trackingUrl ? (
            <div className="mt-4 rounded-xl border border-[#d4af37]/15 bg-[#14110e] px-4 py-3 text-sm text-[#f3eee4]">
              {order.carrier ? <p className="font-medium">{order.carrier}</p> : null}
              {order.trackingCode ? <p className="mt-1 font-medium">Tracking ID: {order.trackingCode}</p> : null}
              {order.trackingUrl ? (
                <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-[#e8d48a] underline underline-offset-4">
                  Track shipment
                </a>
              ) : null}
            </div>
          ) : null}
        </SurfaceCard>

        <div className="space-y-4">
          <SurfaceCard className="p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-[#f3eee4]">Items</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-[#d7cfc2]">
                  <span className="min-w-0">
                    {item.quantity} × {item.title}
                  </span>
                  <span className="shrink-0 font-medium text-[#f3eee4]">{formatMoney(item.priceCents * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-[#d4af37]/15 pt-4 text-sm">
              <div className="flex justify-between text-[#9a9080]">
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
              {order.bundleDiscountCents > 0 ? (
                <div className="flex justify-between text-emerald-400">
                  <dt>Bundle discount</dt>
                  <dd>−{formatMoney(order.bundleDiscountCents)}</dd>
                </div>
              ) : null}
              {order.discountCents > 0 ? (
                <div className="flex justify-between text-emerald-400">
                  <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                  <dd>−{formatMoney(order.discountCents)}</dd>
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
            {order.status !== "pending" ? <p className="mt-3 text-xs text-[#8a8276]">{paymentLabel(order)}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              <Link
                href={`/account/orders/${order.id}/invoice`}
                className="inline-flex min-h-10 items-center rounded-full border border-[#d4af37]/30 px-4 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#d4af37]/10"
              >
                Download invoice (PDF)
              </Link>
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#25d366]/50 px-4 text-sm font-semibold text-[#25d366] transition hover:bg-[#25d366]/10"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp support
                </a>
              ) : null}
              <ReorderButton
                items={order.items}
                className="inline-flex min-h-10 items-center rounded-full border border-[#d4af37]/30 px-4 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#d4af37]/10"
              />
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-[#f3eee4]">Delivery address</h3>
            <p className="mt-3 text-sm leading-6 text-[#9a9080]">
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
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}