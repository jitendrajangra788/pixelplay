import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";

/**
 * Razorpay configuration.
 * - Key ID: Setting.razorpayKeyId (admin Integrations) or env RAZORPAY_KEY_ID.
 * - Key secret: env RAZORPAY_KEY_SECRET only (never stored in DB).
 * - Webhook secret: env RAZORPAY_WEBHOOK_SECRET (falls back to key secret).
 * Live mode needs both Key ID (rzp_live_… or rzp_test_…) and the secret.
 */
export type RazorpayConfig = {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  live: boolean;
};

export async function getRazorpayConfig(): Promise<RazorpayConfig> {
  const setting = await prisma.setting.findUnique({
    where: { id: "site" },
    select: { razorpayKeyId: true },
  });
  const keyId = (setting?.razorpayKeyId || process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || "").trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || keySecret || "").trim();
  return {
    keyId,
    keySecret,
    webhookSecret,
    live: Boolean(keyId && keySecret),
  };
}

function authHeader(secret: string) {
  const credentials = Buffer.from(secret + ":").toString("base64");
  return "Basic " + credentials;
}

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  status: string;
};

export async function createRazorpayOrder(input: {
  config: RazorpayConfig;
  amountCents: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: authHeader(input.config.keySecret),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: input.amountCents,
      currency: input.currency || "INR",
      receipt: input.receipt.slice(0, 40),
      payment_capture: 1,
      notes: input.notes ?? {},
    }),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as
    | (RazorpayOrder & { error?: { description?: string } })
    | null;
  if (!response.ok || !data?.id) {
    throw new Error(data?.error?.description || `Razorpay order creation failed (${response.status}).`);
  }
  return data;
}

export type RazorpayPaymentDetails = {
  method: "upi" | "card" | "netbanking" | "wallet";
  brand: string;
  last4: string;
};

export async function fetchRazorpayPayment(
  config: RazorpayConfig,
  paymentId: string,
): Promise<RazorpayPaymentDetails | null> {
  try {
    const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: authHeader(config.keySecret) },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      method?: string;
      card?: { network?: string; last4?: string };
      vpa?: string;
      bank?: string;
      wallet?: string;
    };
    const rawMethod = (data.method || "").toLowerCase();
    const method: RazorpayPaymentDetails["method"] =
      rawMethod === "upi"
        ? "upi"
        : rawMethod === "netbanking"
          ? "netbanking"
          : rawMethod === "wallet"
            ? "wallet"
            : "card";
    if (method === "upi") {
      const token = (data.vpa || "").replace(/[^A-Za-z0-9]/g, "");
      return { method, brand: "UPI", last4: (token.slice(-4) || "UPIX").padStart(4, "X") };
    }
    if (method === "netbanking") return { method, brand: data.bank || "Netbanking", last4: "NB01" };
    if (method === "wallet") return { method, brand: data.wallet || "Wallet", last4: "WALL" };
    return {
      method,
      brand: data.card?.network || "Card",
      last4: data.card?.last4 || "CARD",
    };
  } catch {
    return null;
  }
}

export async function refundRazorpayPayment(input: {
  config: RazorpayConfig;
  paymentId: string;
  amountCents: number;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string }> {
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(input.paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: authHeader(input.config.keySecret),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: input.amountCents, speed: "normal", notes: input.notes ?? {} }),
      cache: "no-store",
    },
  );
  const data = (await response.json().catch(() => null)) as
    | { id?: string; status?: string; error?: { description?: string } }
    | null;
  if (!response.ok || !data?.id) {
    throw new Error(data?.error?.description || `Razorpay refund failed (${response.status}).`);
  }
  return { id: data.id, status: data.status || "processed" };
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyRazorpaySignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
  secret: string;
}) {
  if (!input.secret || !input.signature) return false;
  const expected = createHmac("sha256", input.secret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");
  return safeEqual(expected, input.signature);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string | null, secret: string) {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
