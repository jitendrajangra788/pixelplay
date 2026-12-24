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
      return "bg-emerald-500/10 text-emerald-300 border-emerald-400/30";
    case "shipped":
    case "packing":
      return "bg-sky-500/10 text-sky-300 border-sky-400/30";
    case "paid":
      return "bg-[#d4af37]/10 text-[#e8d48a] border-[#d4af37]/35";
    case "cancelled":
      return "bg-rose-500/10 text-rose-300 border-rose-400/30";
    default:
      return "bg-amber-500/10 text-amber-300 border-amber-400/30";
  }
}

export type BadgeTone = "neutral" | "ok" | "warn" | "danger" | "info" | "accent";

type PaymentFacts = {
  status: string;
  totalCents: number;
  refundedCents: number;
  razorpayPaymentId: string;
  paidAt: Date | null;
};

/** Money side of an order, independent of where the parcel is. */
export function paymentState(order: PaymentFacts): { label: string; tone: BadgeTone } {
  const status = normalizeStatus(order.status);
  const paid = status !== "pending" && (status !== "cancelled" || Boolean(order.paidAt));
  if (!paid) return status === "cancelled" ? { label: "Not paid", tone: "neutral" } : { label: "Unpaid", tone: "warn" };
  if (order.refundedCents >= order.totalCents && order.refundedCents > 0) return { label: "Refunded", tone: "danger" };
  if (order.refundedCents > 0) return { label: "Partly refunded", tone: "warn" };
  if (!order.razorpayPaymentId) return { label: "Paid · test", tone: "neutral" };
  return { label: "Paid", tone: "ok" };
}

/** Parcel side of an order. */
export function fulfillmentState(status: string): { label: string; tone: BadgeTone } {
  switch (normalizeStatus(status)) {
    case "packing":
      return { label: "Packing", tone: "info" };
    case "shipped":
      return { label: "Shipped", tone: "info" };
    case "delivered":
      return { label: "Delivered", tone: "ok" };
    case "cancelled":
      return { label: "Cancelled", tone: "danger" };
    case "paid":
      return { label: "Unfulfilled", tone: "accent" };
    default:
      return { label: "Not started", tone: "neutral" };
  }
}

export function nextOrderAction(order: { status: string; trackingCode: string }): { title: string; detail: string } | null {
  switch (normalizeStatus(order.status)) {
    case "pending":
      return { title: "Waiting for payment", detail: "Nothing to ship yet. Follow up with the customer or cancel if it stays unpaid." };
    case "paid":
      return { title: "Start packing", detail: "Move to Packing and print the packing slip." };
    case "packing":
      return order.trackingCode
        ? { title: "Mark as shipped", detail: "Tracking is added — hand over the parcel and mark it shipped." }
        : { title: "Add tracking, then ship", detail: "Enter the courier and tracking number before marking it shipped." };
    case "shipped":
      return { title: "Confirm delivery", detail: "Mark delivered once the courier confirms the drop-off." };
    default:
      return null;
  }
}

export function orderCode(id: string) {
  return id.slice(-8).toUpperCase();
}

export function paymentMethodName(paymentMethod: string) {
  return paymentMethod === "upi"
    ? "UPI"
    : paymentMethod === "netbanking"
      ? "Netbanking"
      : paymentMethod === "wallet"
        ? "Wallet"
        : paymentMethod === "card"
          ? "Card"
          : "Payment";
}

export function paymentLabel(order: Pick<TrackableOrder, "paymentMethod" | "paymentBrand" | "paymentLast4">) {
  const method = paymentMethodName(order.paymentMethod);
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
