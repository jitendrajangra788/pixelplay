import Link from "next/link";
import { formatDate, formatMoney } from "@/lib/utils";
import { orderCode, paymentLabel, statusLabel, statusTone } from "@/lib/order-tracking";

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
  items: { id: string; title: string; quantity: number; priceCents: number }[];
};

export function OrderCard({ order }: { order: OrderCardOrder }) {
  return (
    <li className="rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-4 shadow-[0_12px_30px_-28px_rgba(201,162,39,0.1)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#f3eee4]">
            Order {orderCode(order.id)} · {formatDate(order.createdAt)}
          </p>
          <p className="mt-1 text-xs text-[#9a9080]">
            {order.items.length} item{order.items.length === 1 ? "" : "s"}
            {order.city ? ` · Ships to ${order.city}, ${order.region}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-[#f3eee4]">{formatMoney(order.totalCents)}</p>
          <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusTone(order.status)}`}>
            {statusLabel(order.status)}
          </span>
        </div>
      </div>
      <ul className="mt-3 space-y-1 text-sm text-[#c4b8a4]">
        {order.items.slice(0, 3).map((item) => (
          <li key={item.id}>
            {item.quantity} × {item.title}
          </li>
        ))}
        {order.items.length > 3 ? <li>+{order.items.length - 3} more</li> : null}
      </ul>
      {order.status !== "pending" ? (
        <p className="mt-2 text-xs text-[#7d766a]">{paymentLabel(order)}</p>
      ) : null}
      {order.trackingCode ? <p className="mt-1 text-xs font-medium text-[#e8d48a]">Tracking {order.trackingCode}</p> : null}
      <Link href={`/account/orders/${order.id}`} className="mt-4 inline-flex text-sm font-semibold text-[#e8d48a] underline decoration-[#d4af37]/30 underline-offset-4 hover:decoration-[#e8d48a]">
        Track order →
      </Link>
    </li>
  );
}
