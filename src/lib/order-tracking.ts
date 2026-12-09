export const ORDER_STATUSES = ["pending", "paid", "packing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type TrackableOrder = {
  id: string;
  status: string;
  trackingCode: string;
  carrier?: string;
  trackingUrl?: string;
  createdAt: Date;
  paidAt: Date | null;
  packedAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt?: Date | null;
  paymentBrand: string;
  paymentMethod: string;
  paymentLast4: string;
};

export function normalizeStatus(status: string): OrderStatus {
  if ((ORDER_STATUSES as readonly string[]).includes(status)) return status as OrderStatus;
  return "pending";
}

export function statusLabel(status: string) {
  switch (normalizeStatus(status)) {
    case "pending":
      return "Awaiting payment";
    case "paid":
      return "Payment confirmed";
    case "packing":
      return "Packing";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

export function statusTone(status: string) {
  switch (normalizeStatus(status)) {
    case "delivered":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "shipped":
    case "packing":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "paid":
      return "bg-neutral-100 text-neutral-800 border-neutral-200";
    case "cancelled":
      return "bg-rose-50 text-rose-800 border-rose-200";
    default:
      return "bg-amber-50 text-amber-900 border-amber-200";
  }
}

export function orderCode(id: string) {
  return id.slice(-8).toUpperCase();
}

export function paymentLabel(order: Pick<TrackableOrder, "paymentMethod" | "paymentBrand" | "paymentLast4">) {
  const method =
    order.paymentMethod === "upi"
      ? "UPI"
      : order.paymentMethod === "netbanking"
        ? "Netbanking"
        : order.paymentMethod === "wallet"
          ? "Wallet"
          : order.paymentMethod === "card"
            ? "Card"
            : "Payment";
  const tail =
    order.paymentLast4 && !["NB01", "WALL"].includes(order.paymentLast4) ? ` · ${order.paymentLast4}` : "";
  return `${method}${order.paymentBrand ? ` · ${order.paymentBrand}` : ""}${tail}`;
}

type TimelineStep = {
  id: OrderStatus;
  label: string;
  detail: string;
  at: Date | null;
  state: "done" | "current" | "todo";
};

export function orderTimeline(order: TrackableOrder): TimelineStep[] {
  const status = normalizeStatus(order.status);
  if (status === "cancelled") {
    return [
      {
        id: "cancelled",
        label: "Cancelled",
        detail: "This order was cancelled.",
        at: order.cancelledAt ?? order.createdAt,
        state: "current",
      },
    ];
  }

  const sequence: { id: OrderStatus; label: string; detail: string; at: Date | null }[] = [
    { id: "pending", label: "Order placed", detail: "We received your checkout details.", at: order.createdAt },
    {
      id: "paid",
      label: "Payment confirmed",
      detail: order.paidAt ? paymentLabel(order) : "Waiting for payment gateway confirmation.",
      at: order.paidAt,
    },
    {
      id: "packing",
      label: "Packing",
      detail: "Your puzzle is being packed for dispatch.",
      at: order.packedAt,
    },
    {
      id: "shipped",
      label: "Shipped",
      detail: order.trackingCode
        ? `${order.carrier ? `${order.carrier} · ` : ""}Tracking ${order.trackingCode}`
        : "Courier pickup scheduled.",
      at: order.shippedAt,
    },
    {
      id: "delivered",
      label: "Delivered",
      detail: "Package marked as delivered.",
      at: order.deliveredAt,
    },
  ];

  const currentIndex = Math.max(
    0,
    sequence.findIndex((step) => step.id === status),
  );

  return sequence.map((step, index) => ({
    ...step,
    state: index < currentIndex ? "done" : index === currentIndex ? "current" : "todo",
  }));
}

export function makeTrackingCode() {
  const chunk = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `A3${chunk}${Date.now().toString().slice(-4)}`;
}
