import "server-only";

import { prisma } from "@/lib/db";
import { defaultShippingRates, type ShippingRates } from "@/lib/shipping";

export type StoreCommerce = ShippingRates & {
  currency: string;
  taxEnabled: boolean;
  defaultTaxPercent: number;
  paymentGatewayName: string;
  enableUpi: boolean;
  enableCard: boolean;
  enableNetbanking: boolean;
  enableWallet: boolean;
  orderNotifyEmail: string;
  shippingPolicy: string;
  returnsPolicy: string;
  razorpayKeyId: string;
  stripePublishableKey: string;
  whatsappNumber: string;
  bundleMinQty: number;
  bundleDiscountPercent: number;
};

const ratesFallback = defaultShippingRates();

const fallback: StoreCommerce = {
  ...ratesFallback,
  currency: "INR",
  taxEnabled: false,
  defaultTaxPercent: 0,
  paymentGatewayName: "A3 Pay",
  enableUpi: true,
  enableCard: true,
  enableNetbanking: true,
  enableWallet: true,
  orderNotifyEmail: "",
  shippingPolicy: "",
  returnsPolicy: "",
  razorpayKeyId: "",
  stripePublishableKey: "",
  whatsappNumber: "",
  bundleMinQty: 0,
  bundleDiscountPercent: 0,
};

export async function getStoreCommerce(): Promise<StoreCommerce> {
  const setting = await prisma.setting.findUnique({
    where: { id: "site" },
    select: {
      currency: true,
      freeShippingCents: true,
      flatShippingCents: true,
      defaultTaxPercent: true,
      taxEnabled: true,
      paymentGatewayName: true,
      enableUpi: true,
      enableCard: true,
      enableNetbanking: true,
      enableWallet: true,
      orderNotifyEmail: true,
      shippingPolicy: true,
      returnsPolicy: true,
      razorpayKeyId: true,
      stripePublishableKey: true,
      whatsappNumber: true,
      bundleMinQty: true,
      bundleDiscountPercent: true,
    },
  });
  if (!setting) return fallback;
  return {
    currency: setting.currency || "INR",
    freeShippingCents: setting.freeShippingCents ?? ratesFallback.freeShippingCents,
    flatShippingCents: setting.flatShippingCents ?? ratesFallback.flatShippingCents,
    defaultTaxPercent: setting.defaultTaxPercent,
    taxEnabled: setting.taxEnabled,
    paymentGatewayName: setting.paymentGatewayName || "A3 Pay",
    enableUpi: setting.enableUpi,
    enableCard: setting.enableCard,
    enableNetbanking: setting.enableNetbanking,
    enableWallet: setting.enableWallet,
    orderNotifyEmail: setting.orderNotifyEmail,
    shippingPolicy: setting.shippingPolicy,
    returnsPolicy: setting.returnsPolicy,
    razorpayKeyId: setting.razorpayKeyId,
    stripePublishableKey: setting.stripePublishableKey,
    whatsappNumber: setting.whatsappNumber ?? "",
    bundleMinQty: setting.bundleMinQty ?? 0,
    bundleDiscountPercent: setting.bundleDiscountPercent ?? 0,
  };
}

export function enabledPaymentMethods(commerce: StoreCommerce) {
  const methods: Array<"upi" | "card" | "netbanking" | "wallet"> = [];
  if (commerce.enableUpi) methods.push("upi");
  if (commerce.enableCard) methods.push("card");
  if (commerce.enableNetbanking) methods.push("netbanking");
  if (commerce.enableWallet) methods.push("wallet");
  return methods.length ? methods : (["card"] as const);
}

export function getIntegrationStatus(commerce: StoreCommerce) {
  return [
    {
      id: "demo-pay",
      name: commerce.paymentGatewayName || "A3 Pay",
      kind: "Payment",
      status: "active" as const,
      detail: "Demo checkout gateway — marks orders paid without an external PSP.",
    },
    {
      id: "razorpay",
      name: "Razorpay",
      kind: "Payment",
      status: commerce.razorpayKeyId || process.env.RAZORPAY_KEY_ID ? ("configured" as const) : ("idle" as const),
      detail: process.env.RAZORPAY_KEY_SECRET
        ? `Live checkout active — customers pay via Razorpay (UPI, cards, netbanking). Webhook: /api/payments/razorpay/webhook.`
        : commerce.razorpayKeyId
          ? `Key ID saved, but RAZORPAY_KEY_SECRET is not set in env — demo gateway is still serving checkout.`
          : "Add Key ID here + RAZORPAY_KEY_SECRET in server env to switch to live Razorpay payments.",
    },
    {
      id: "stripe",
      name: "Stripe",
      kind: "Payment",
      status: commerce.stripePublishableKey || process.env.STRIPE_PUBLISHABLE_KEY ? ("configured" as const) : ("idle" as const),
      detail: commerce.stripePublishableKey
        ? `Publishable key saved (${commerce.stripePublishableKey.slice(0, 10)}…).`
        : "Optional publishable key for a future Stripe checkout.",
    },
    {
      id: "email",
      name: "Order email alerts",
      kind: "Notifications",
      status: commerce.orderNotifyEmail ? ("configured" as const) : ("idle" as const),
      detail: commerce.orderNotifyEmail
        ? `Notify ${commerce.orderNotifyEmail} on paid orders (logged until SMTP is connected).`
        : "Set an order notify email to capture paid-order alerts.",
    },
    {
      id: "whatsapp",
      name: "WhatsApp chat",
      kind: "Notifications",
      status: commerce.whatsappNumber ? ("configured" as const) : ("idle" as const),
      detail: commerce.whatsappNumber
        ? `Floating WhatsApp button + order chat links use ${commerce.whatsappNumber}.`
        : "Add a WhatsApp number in Integrations to show the chat button.",
    },
    {
      id: "smtp",
      name: "Email (SMTP)",
      kind: "Notifications",
      status: process.env.SMTP_HOST ? ("configured" as const) : ("idle" as const),
      detail: process.env.SMTP_HOST
        ? "Paid, packing, shipped, delivered, refund and restock emails + segment campaigns are sent to customers."
        : "Set SMTP_HOST/PORT/USER/PASS in server env to email customers automatically (else orders log only).",
    },
    {
      id: "whatsapp-api",
      name: "WhatsApp auto-updates",
      kind: "Notifications",
      status: process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID ? ("active" as const) : ("idle" as const),
      detail:
        process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID
          ? `Order status changes send the "${process.env.WHATSAPP_TEMPLATE || "order_update"}" template to the customer.`
          : "Optional Meta WhatsApp Cloud API: set WHATSAPP_TOKEN, WHATSAPP_PHONE_ID and an approved 3-variable template (name, order, update).",
    },
    {
      id: "shiprocket",
      name: "Shiprocket",
      kind: "Shipping",
      status: process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD ? ("active" as const) : ("idle" as const),
      detail:
        process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD
          ? `One-click AWB, label and pickup from each order (pickup "${process.env.SHIPROCKET_PICKUP || "Primary"}").`
          : "Set SHIPROCKET_EMAIL + SHIPROCKET_PASSWORD (API user) and SHIPROCKET_PICKUP in server env for one-click shipping.",
    },
  ];
}
