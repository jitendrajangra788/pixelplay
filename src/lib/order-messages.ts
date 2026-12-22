import { normalizeStatus, orderCode } from "@/lib/order-tracking";
import { formatMoney } from "@/lib/utils";

type MessageOrder = {
  id: string;
  shippingName: string;
  totalCents: number;
  status: string;
  trackingCode?: string;
  carrier?: string;
  trackingUrl?: string;
};

/** One-line status update shared by the WhatsApp template and the manual wa.me message. */
export function statusUpdateLine(order: MessageOrder) {
  const status = normalizeStatus(order.status);
  switch (status) {
    case "pending":
      return `your order of ${formatMoney(order.totalCents)} is waiting for payment`;
    case "paid":
      return `payment of ${formatMoney(order.totalCents)} is confirmed and we're preparing your order`;
    case "packing":
      return "your puzzle is being packed for dispatch";
    case "shipped": {
      const tracking = [order.carrier, order.trackingCode ? `tracking ${order.trackingCode}` : "", order.trackingUrl]
        .filter(Boolean)
        .join(" · ");
      return tracking ? `your order has shipped (${tracking})` : "your order has shipped";
    }
    case "delivered":
      return "your order was delivered — enjoy the puzzle!";
    case "cancelled":
      return "your order has been cancelled";
  }
}

export function customerWhatsappMessage(order: MessageOrder) {
  const name = order.shippingName.split(" ")[0] || "there";
  return `Hi ${name}, update on A3 IQ Puzzle order #${orderCode(order.id)}: ${statusUpdateLine(order)}.`;
}
