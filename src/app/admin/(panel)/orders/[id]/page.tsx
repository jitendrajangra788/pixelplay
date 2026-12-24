import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Mail, MessageCircle, Phone, Sparkles, UserRound } from "lucide-react";
import { OrderNoteForm, RefundOrderForm, RestockOrderButton, ShiprocketPanel } from "@/components/admin/order-fulfillment-forms";
import { CopyButton } from "@/components/admin/copy-button";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { TrackingEditor } from "@/components/admin/tracking-editor";
import { AdminBadge, AdminFormCard } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { markOrderAlertsRead, pruneOrphanOrderAlerts } from "@/lib/admin-notifications";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { customerWhatsappMessage } from "@/lib/order-messages";
import { fulfillmentState, nextOrderAction, normalizeStatus, orderCode, orderTimeline, paymentLabel, paymentState, statusLabel } from "@/lib/order-tracking";
import { shiprocketConfigured } from "@/lib/shiprocket";
import { buttonClass, compactGhostButtonClass, ghostButtonClass } from "@/lib/styles";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Order detail" };

function adminStatusText(status: string) {
  return normalizeStatus(status) === "delivered" ? "Completed" : statusLabel(status);
}

export default async function AdminOrderDetailPage({ params }: IdProps) {
  await requirePermission("orders:manage");
  const { id } = await params;
  const order = await prisma.shopOrder.findUnique({
    where: { id },
    include: { items: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!order) {
    await pruneOrphanOrderAlerts();
    notFound();
  }
  await markOrderAlertsRead(order.id);

  const puzzleIds = order.items.map((item) => item.puzzleId).filter((value): value is string => Boolean(value));
  const puzzles = puzzleIds.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: puzzleIds } },
        select: {
          id: true,
          slug: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } },
        },
      })
    : [];
  const puzzleMap = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));

  const timeline = orderTimeline(order);
  const subtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const status = normalizeStatus(order.status);
  const payment = paymentState(order);
  const fulfillment = fulfillmentState(order.status);
  const next = nextOrderAction(order);
  const code = orderCode(order.id);
  const customerHref = order.user ? `/admin/customers/${order.user.id}` : null;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const whatsapp = whatsappLink(order.phone, customerWhatsappMessage(order));
  const fullAddress = [
    order.shippingName,
    order.address1,
    order.address2,
    [order.city, order.region, order.postalCode].filter(Boolean).join(", "),
    order.country,
    order.phone ? `Phone: ${order.phone}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <>
      <AdminHeader
        title={`#${code}`}
        description={`${adminStatusText(order.status)} · ${formatDate(order.createdAt)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/orders/${order.id}/slip`} className={buttonClass} target="_blank">
              Packing slip
            </Link>
            <Link href={`/admin/orders/${order.id}/invoice`} className={ghostButtonClass} target="_blank">
              Invoice
            </Link>
            {order.accessToken ? (
              <Link href={`/checkout/confirmation/${order.accessToken}`} className={cn(ghostButtonClass, "max-sm:hidden")} target="_blank">
                Customer view
              </Link>
            ) : null}
          </div>
        }
      />

      <section className="mb-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <AdminBadge tone={payment.tone}>Payment · {payment.label}</AdminBadge>
            <AdminBadge tone={fulfillment.tone}>Fulfillment · {fulfillment.label}</AdminBadge>
            {order.refundedCents > 0 ? (
              <AdminBadge tone="danger">Refunded {formatMoney(order.refundedCents)}</AdminBadge>
            ) : null}
            {order.trackingCode ? (
              <span className="max-w-full truncate rounded-full border border-neutral-200 bg-[#fafafa] px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                {order.carrier ? `${order.carrier} · ` : ""}
                {order.trackingCode}
              </span>
            ) : null}
          </div>
          <div className="text-right">
            <p className="text-xl font-semibold tabular-nums tracking-tight text-neutral-950">{formatMoney(order.totalCents)}</p>
            <p className="text-[11px] text-neutral-500">
              {itemCount} item{itemCount === 1 ? "" : "s"}
              {order.shippingCents ? ` · Ship ${formatMoney(order.shippingCents)}` : " · Free ship"}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-0 lg:grid-cols-4">
          <SummaryCell label="Customer" value={order.shippingName || order.email} href={customerHref} />
          <SummaryCell label="Phone" value={order.phone || "—"} href={order.phone ? `tel:${order.phone.replace(/[^\d+]/g, "")}` : null} />
          <SummaryCell label="Payment" value={status === "pending" ? "Awaiting payment" : paymentLabel(order)} />
          <SummaryCell
            label="Destination"
            value={[order.city, order.region, order.postalCode].filter(Boolean).join(", ") || "—"}
            last
          />
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-neutral-100 bg-[#fafafa] px-4 py-3 sm:px-5">
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noreferrer" className={cn(compactGhostButtonClass, "inline-flex items-center gap-1.5")}>
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
              WhatsApp customer
            </a>
          ) : null}
          {order.phone ? (
            <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className={cn(compactGhostButtonClass, "inline-flex items-center gap-1.5")}>
              <Phone className="h-3.5 w-3.5 text-sky-600" strokeWidth={1.75} aria-hidden="true" />
              Call
            </a>
          ) : null}
          <a
            href={`mailto:${order.email}?subject=${encodeURIComponent(`Your A3 IQ Puzzle order #${code}`)}`}
            className={cn(compactGhostButtonClass, "inline-flex items-center gap-1.5")}
          >
            <Mail className="h-3.5 w-3.5 text-violet-600" strokeWidth={1.75} aria-hidden="true" />
            Email
          </a>
          <CopyButton text={fullAddress} label="Copy address" />
          {order.trackingCode ? <CopyButton text={order.trackingCode} label="Copy tracking" /> : null}
        </div>
      </section>

      {next ? (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#c9a227]/35 bg-[#fffbeb] px-4 py-3">
          <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#c9a227] text-white">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-950">Next: {next.title}</p>
            <p className="mt-0.5 text-xs text-neutral-600">{next.detail}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.9fr)] xl:items-start">
        <div className="grid gap-4">
          <AdminFormCard
            title="Fulfillment"
            description={
              status === "delivered"
                ? "This order is closed."
                : status === "cancelled"
                  ? "Cancelled — restock if needed."
                  : "Move one step at a time: Paid → Packing → Shipped → Delivered."
            }
          >
            <OrderStatusForm
              orderId={order.id}
              status={order.status}
              showRestock
              paidAt={order.paidAt}
              packedAt={order.packedAt}
              shippedAt={order.shippedAt}
              deliveredAt={order.deliveredAt}
            />
            {status === "cancelled" ? <RestockOrderButton orderId={order.id} restocked={order.restocked} /> : null}
          </AdminFormCard>

          <AdminFormCard title="Products">
            <ul className="divide-y divide-neutral-100">
              {order.items.map((item) => {
                const puzzle = item.puzzleId ? puzzleMap.get(item.puzzleId) : null;
                const image = puzzle?.images[0]?.imageUrl;
                return (
                  <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-[10px] font-semibold text-neutral-400">A3</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      {puzzle?.slug ? (
                        <Link href={`/admin/puzzles/${puzzle.id}/edit`} className="text-sm font-semibold text-neutral-950 hover:underline">
                          {item.title}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-neutral-950">{item.title}</p>
                      )}
                      <p className="mt-0.5 text-xs text-neutral-500">
                        {formatMoney(item.priceCents)} × {item.quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-neutral-950">
                      {formatMoney(item.priceCents * item.quantity)}
                    </p>
                  </li>
                );
              })}
            </ul>

            <dl className="mt-1 space-y-2 border-t border-neutral-100 pt-3 text-sm">
              <MoneyRow label="Subtotal" value={formatMoney(subtotal)} />
              {order.bundleDiscountCents > 0 ? (
                <MoneyRow label="Bundle discount" value={`−${formatMoney(order.bundleDiscountCents)}`} tone="ok" />
              ) : null}
              {order.discountCents > 0 || order.promoCode ? (
                <MoneyRow
                  label={`Discount${order.promoCode ? ` · ${order.promoCode}` : ""}`}
                  value={`−${formatMoney(order.discountCents)}`}
                  tone="ok"
                />
              ) : null}
              <MoneyRow label="Shipping" value={order.shippingCents ? formatMoney(order.shippingCents) : "Free"} />
              <MoneyRow label="Total" value={formatMoney(order.totalCents)} strong />
            </dl>
          </AdminFormCard>

          <AdminFormCard title="Timeline">
            <ol>
              {timeline.map((step, index) => {
                const isLast = index === timeline.length - 1;
                return (
                  <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute left-[0.69rem] top-5 h-[calc(100%-0.35rem)] w-px",
                          step.state === "done" ? "bg-emerald-300" : "bg-neutral-200",
                        )}
                      />
                    ) : null}
                    <span
                      className={cn(
                        "relative z-[1] mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                        step.state === "done"
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : step.state === "current"
                            ? "border-[#c9a227] bg-[#fffbeb] text-[#8f7320]"
                            : "border-neutral-300 bg-white text-neutral-400",
                      )}
                    >
                      {step.state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : index + 1}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5 sm:flex sm:items-start sm:justify-between sm:gap-3">
                      <div>
                        <p className={cn("text-sm font-medium", step.state === "todo" ? "text-neutral-400" : "text-neutral-950")}>
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-neutral-500">{step.detail}</p>
                      </div>
                      {step.at ? <p className="mt-1 shrink-0 text-[11px] text-neutral-400 sm:mt-0.5">{formatDate(step.at)}</p> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </AdminFormCard>
        </div>

        <div className="grid gap-4">
          <AdminFormCard title="Ship to">
            <div className="rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-3">
              <p className="font-semibold text-neutral-950">{order.shippingName}</p>
              <p className="mt-1.5 text-sm leading-6 text-neutral-600">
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
            </div>
            <div className="mt-3 space-y-2.5 text-sm">
              <InfoRow label="Phone" value={order.phone || "—"} href={order.phone ? `tel:${order.phone}` : undefined} />
              <InfoRow label="Email" value={order.email} href={`mailto:${order.email}`} />
              {customerHref ? (
                <Link href={customerHref} className="inline-flex items-center gap-1 text-xs font-semibold text-[#8f7320] hover:underline">
                  <UserRound className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Customer profile
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              ) : (
                <p className="text-xs text-neutral-500">Guest checkout</p>
              )}
              {order.customerNote ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800/80">Customer note</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-amber-950">{order.customerNote}</p>
                </div>
              ) : null}
            </div>
          </AdminFormCard>

          <AdminFormCard title="Courier" description="Shiprocket — AWB, label and pickup.">
            <ShiprocketPanel
              orderId={order.id}
              status={status}
              configured={shiprocketConfigured()}
              trackingCode={order.trackingCode}
              labelUrl={order.labelUrl}
            />
          </AdminFormCard>

          <AdminFormCard title="Tracking">
            <TrackingEditor
              orderId={order.id}
              trackingCode={order.trackingCode}
              carrier={order.carrier}
              trackingUrl={order.trackingUrl}
            />
          </AdminFormCard>

          <AdminFormCard title="Staff note" description="Internal only.">
            <OrderNoteForm orderId={order.id} adminNote={order.adminNote} />
          </AdminFormCard>

          {order.paidAt ? (
            <AdminFormCard
              title="Refund"
              description={order.refundedAt ? `Last refund ${formatDate(order.refundedAt)}${order.refundNote ? ` · ${order.refundNote}` : ""}` : "Full or partial."}
            >
              <RefundOrderForm
                orderId={order.id}
                refundableCents={order.totalCents - order.refundedCents}
                refundedCents={order.refundedCents}
                razorpay={Boolean(order.razorpayPaymentId)}
                cancelled={status === "cancelled"}
              />
            </AdminFormCard>
          ) : null}
        </div>
      </div>
    </>
  );
}

function SummaryCell({
  label,
  value,
  href,
  last,
}: {
  label: string;
  value: string;
  href?: string | null;
  last?: boolean;
}) {
  return (
    <div className={cn("min-w-0 px-4 py-3 sm:px-5", !last && "lg:border-r lg:border-neutral-100")}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
      {href ? (
        <Link href={href} className="mt-1 block truncate text-sm font-medium text-neutral-950 hover:text-[#8f7320] hover:underline">
          {value}
        </Link>
      ) : (
        <p className="mt-1 truncate text-sm font-medium text-neutral-950">{value}</p>
      )}
    </div>
  );
}

function InfoRow({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p className="text-[11px] font-medium text-neutral-400">{label}</p>
      {href ? (
        <a href={href} className="truncate text-sm text-neutral-900 hover:text-[#8f7320] hover:underline">
          {value}
        </a>
      ) : (
        <p className="truncate text-sm text-neutral-900">{value}</p>
      )}
    </div>
  );
}

function MoneyRow({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "ok";
}) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "border-t border-neutral-100 pt-2 text-base font-semibold")}>
      <dt className={strong ? "text-neutral-950" : "text-neutral-500"}>{label}</dt>
      <dd className={cn("tabular-nums", tone === "ok" ? "text-emerald-700" : "text-neutral-950")}>{value}</dd>
    </div>
  );
}
