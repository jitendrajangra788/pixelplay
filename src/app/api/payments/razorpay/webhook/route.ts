import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { completePaidOrder } from "@/lib/order-payment";
import { getRazorpayConfig, verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export const runtime = "nodejs";

/**
 * Razorpay webhook. Configure in Razorpay Dashboard → Settings → Webhooks:
 * URL  https://a3iqpuzzle.com/api/payments/razorpay/webhook
 * Secret = RAZORPAY_WEBHOOK_SECRET in server env.
 * Handles payment.captured so orders settle even if the browser closed
 * before the verify call completed.
 */
export async function POST(request: Request) {
  const config = await getRazorpayConfig();
  if (!config.webhookSecret) {
    return NextResponse.json({ ok: false, message: "Webhook secret is not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!verifyRazorpayWebhookSignature(rawBody, signature, config.webhookSecret)) {
    return NextResponse.json({ ok: false, message: "Invalid signature." }, { status: 400 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          method?: string;
          status?: string;
          card?: { network?: string; last4?: string };
          vpa?: string;
          bank?: string;
          wallet?: string;
        };
      };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  if (payload.event !== "payment.captured" && payload.event !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: payload.event ?? "unknown" });
  }

  const entity = payload.payload?.payment?.entity;
  const razorpayOrderId = entity?.order_id ?? "";
  const razorpayPaymentId = entity?.id ?? "";
  if (!razorpayOrderId) return NextResponse.json({ ok: true, ignored: "no-order" });

  const order = await prisma.shopOrder.findFirst({
    where: { razorpayOrderId },
    select: { id: true, status: true },
  });
  if (!order) return NextResponse.json({ ok: true, ignored: "order-not-found" });
  if (order.status === "paid") return NextResponse.json({ ok: true, alreadyPaid: true });

  const rawMethod = (entity?.method || "").toLowerCase();
  const method =
    rawMethod === "upi" ? "upi" : rawMethod === "netbanking" ? "netbanking" : rawMethod === "wallet" ? "wallet" : "card";
  const brand =
    method === "upi"
      ? "UPI"
      : method === "netbanking"
        ? entity?.bank || "Netbanking"
        : method === "wallet"
          ? entity?.wallet || "Wallet"
          : entity?.card?.network || "Card";
  const last4 =
    method === "upi"
      ? ((entity?.vpa || "").replace(/[^A-Za-z0-9]/g, "").slice(-4) || "UPIX").padStart(4, "X")
      : method === "card"
        ? entity?.card?.last4 || "CARD"
        : method === "netbanking"
          ? "NB01"
          : "WALL";

  const result = await completePaidOrder({
    orderId: order.id,
    method,
    brand,
    last4,
    razorpayOrderId,
    razorpayPaymentId,
  });
  if (!result.ok) {
    // 500 makes Razorpay retry — important if stock/promo raced the verify call.
    return NextResponse.json({ ok: false, message: result.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
