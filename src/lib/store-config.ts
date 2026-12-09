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
    },
  });
  if (!setting) return fallback;
  return {
    currency: setting.currency || "INR",
    freeShippingCents: setting.freeShippingCents || ratesFallback.freeShippingCents,
    flatShippingCents: setting.flatShippingCents || ratesFallback.flatShippingCents,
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
      detail: commerce.razorpayKeyId
        ? `Key ${commerce.razorpayKeyId.slice(0, 8)}… (public). Secret stays in env if set.`
        : "Add a Key ID in Integrations, or set RAZORPAY_KEY_ID in env for live mode later.",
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
      id: "newsletter",
      name: "Newsletter list",
      kind: "Marketing",
      status: "active" as const,
      detail: "Home subscribe writes to Subscribers + Enquiries.",
    },
  ];
}
