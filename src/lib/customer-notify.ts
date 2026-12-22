import "server-only";

import { prisma } from "@/lib/db";
import {
  sendOrderCancelledEmail,
  sendOrderConfirmationEmail,
  sendOrderDeliveredEmail,
  sendOrderPackingEmail,
  sendOrderShippedEmail,
} from "@/lib/mail";
import { statusUpdateLine } from "@/lib/order-messages";
import { normalizeStatus, orderCode, type OrderStatus } from "@/lib/order-tracking";
import { sendWhatsAppTemplate } from "@/lib/whatsapp-api";

export type NotifyResult = { email: boolean; whatsapp: boolean };

/**
 * Sends the customer an email + WhatsApp update for a status change.
 * Every channel is best-effort: a missing SMTP/WhatsApp setup just skips it.
 */
export async function notifyCustomerOrderStatus(orderId: string, status?: OrderStatus): Promise<NotifyResult> {
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { items: { select: { title: true, quantity: true, priceCents: true } } },
  });
  if (!order) return { email: false, whatsapp: false };
  const current = status ?? normalizeStatus(order.status);

  const emailSender =
    current === "paid"
      ? sendOrderConfirmationEmail
      : current === "packing"
        ? sendOrderPackingEmail
        : current === "shipped"
          ? sendOrderShippedEmail
          : current === "delivered"
            ? sendOrderDeliveredEmail
            : current === "cancelled"
              ? sendOrderCancelledEmail
              : null;

  const [email, whatsapp] = await Promise.all([
    emailSender ? emailSender(order).catch(() => false) : Promise.resolve(false),
    order.phone
      ? sendWhatsAppTemplate({
          phone: order.phone,
          params: [
            order.shippingName.split(" ")[0] || "there",
            orderCode(order.id),
            statusUpdateLine({ ...order, status: current }),
          ],
        }).catch(() => false)
      : Promise.resolve(false),
  ]);
  return { email, whatsapp };
}
