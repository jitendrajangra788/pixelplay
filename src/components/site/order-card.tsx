import Link from "next/link";
import { ChevronRight, MapPin, RotateCcw } from "lucide-react";
import { ReorderButton } from "@/components/site/reorder-button";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { normalizeStatus, orderCode, paymentLabel, statusLabel, statusTone } from "@/lib/order-tracking";

type OrderCardOrder = {
  id: string;
  status: string;
  totalCents: number;
  createdAt: Date;
  city: string;
  region: string;
  trackingCode: string;
  paymentMethod: string;
  paymentBrand: string;
  paymentLast4: string;
  items: { id: string; puzzleId: string | null; title: string; quantity: number; priceCents: number }[];
};

const steps = ["Paid", "Packing", "Shipped", "Delivered"] as const;
const stepIndex: Record<string, number> = { pending: 0, paid: 1, packing: 2, shipped: 3, delivered: 4 };

function ProgressTrack({ status }: { status: string }) {
  const normalized = normalizeStatus(status);
  if (normalized === "cancelled") {
    return <p className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-300">This order was cancelled.</p>;
  }
  const reached = stepIndex[normalized] ?? 0;

  return (
    <div aria-label={`Progress: ${statusLabel(status)}`}>
      <div className="flex items-center gap-1">
        {steps.map((step, index) => (
          <span
            key={step}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              index < reached ? (normalized === "delivered" ? "bg-emerald-400" : "bg-gradient-to-r from-[#e4c65a] to-[#c9a227]") : "bg-white/[0.08]",
            )}
          />
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-4 text-[10px] font-medium sm:text-[11px]">
        {steps.map((step, index) => (
          <span
            key={step}
            className={cn(
              index === 0 ? "text-left" : index === steps.length - 1 ? "text-right" : "text-center",
              index < reached ? "text-[#d9cfb8]" : "text-[#5f584d]",
              index === reached - 1 && "font-semibold text-[#f0d56a]",
              index === reached - 1 && normalized === "delivered" && "text-emerald-300",
            )}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  );
}

export function OrderCard({ order }: { order: OrderCardOrder }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <li className="overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-gradient-to-b from-[#15120d] to-[#0f0d0a] transition hover:border-[#d4af37]/40">
      <Link href={`/account/orders/${order.id}`} className="block p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-syne)] text-[15px] font-bold tracking-tight text-[#f5f3eb]">#{orderCode(order.id)}</p>
            <p className="mt-0.5 text-xs text-[#8a8276]">
              {formatDate(order.createdAt)} · {itemCount} item{itemCount === 1 ? "" : "s"}
            </p>
          </div>
          <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusTone(order.status)}`}>
            {statusLabel(order.status)}
          </span>
        </div>

        <ul className="mt-3 space-y-1">
          {order.items.slice(0, 2).map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-[#d7cfc2]">{item.title}</span>
              <span className="shrink-0 text-xs text-[#8a8276]">× {item.quantity}</span>
            </li>
          ))}
          {order.items.length > 2 ? <li className="text-xs text-[#8a8276]">+{order.items.length - 2} more</li> : null}
        </ul>

        <div className="mt-4">
          <ProgressTrack status={order.status} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8a8276]">
          {order.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              {order.city}
              {order.region ? `, ${order.region}` : ""}
            </span>
          ) : null}
          {normalizeStatus(order.status) !== "pending" ? <span>{paymentLabel(order)}</span> : null}
          {order.trackingCode ? <span className="font-medium text-[#e8d48a]">Tracking {order.trackingCode}</span> : null}
        </div>
      </Link>

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] bg-black/20 px-4 py-3 sm:px-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#7d7466]">Total</p>
          <p className="whitespace-nowrap text-base font-semibold text-[#f5f3eb] tabular-nums">{formatMoney(order.totalCents)}</p>
        </div>
        <div className="flex items-center gap-2">
          <ReorderButton
            items={order.items}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#d4af37]/30 px-3.5 text-xs font-semibold text-[#d7cfc2] transition hover:border-[#d4af37]/60 hover:text-[#f0d56a]"
            icon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />}
          />
          <Link
            href={`/account/orders/${order.id}`}
            className="inline-flex h-10 items-center gap-1 rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8962e] pl-4 pr-3 text-xs font-semibold text-[#1a1408] transition hover:brightness-110"
          >
            Track <ChevronRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </li>
  );
}
