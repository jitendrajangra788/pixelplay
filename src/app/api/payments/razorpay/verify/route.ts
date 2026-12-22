import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAccount } from "@/lib/account";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { completePaidOrder } from "@/lib/order-payment";
import { fetchRazorpayPayment, getRazorpayConfig, verifyRazorpaySignature } from "@/lib/razorpay";

export const runtime = "nodejs";

/** Verifies the Razorpay checkout signature and marks the order paid. */
export async function POST(request: Request) {
  const config = await getRazorpayConfig();
  if (!config.live) {
    return NextResponse.json({ ok: false, message: "Razorpay is not configured on this store yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  } | null;
  const razorpayOrderId = String(body?.razorpay_order_id ?? "");
  const razorpayPaymentId = String(body?.razorpay_payment_id ?? "");
  const signature = String(body?.razorpay_signature ?? "");
  if (!razorpayOrderId || !razorpayPaymentId || !signature) {
    return NextResponse.json({ ok: false, message: "Missing payment details." }, { status: 400 });
  }

  if (!verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, signature, secret: config.keySecret })) {
    return NextResponse.json({ ok: false, message: "Payment could not be verified. If money was deducted, it will be confirmed shortly." }, { status: 400 });
  }

  const order = await prisma.shopOrder.findFirst({
    where: { razorpayOrderId },
    select: { id: true, userId: true, email: true },
  });
  if (!order) return NextResponse.json({ ok: false, message: "Order not found for this payment." }, { status: 404 });

  const jar = await cookies();
  const account = await getAccount();
  const viaCookie = jar.get(CHECKOUT_COOKIE)?.value === order.id;
  const viaAccount = Boolean(account && (account.id === order.userId || account.email.toLowerCase() === order.email.toLowerCase()));
  if (!viaCookie && !viaAccount) {
    return NextResponse.json({ ok: false, message: "Checkout expired." }, { status: 401 });
  }

  const details = await fetchRazorpayPayment(config, razorpayPaymentId).catch(() => null);
  const result = await completePaidOrder({
    orderId: order.id,
    method: details?.method ?? "card",
    brand: details?.brand ?? "Razorpay",
    last4: details?.last4 ?? "----",
    razorpayOrderId,
    razorpayPaymentId,
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: 422 });
  }

  jar.delete(CHECKOUT_COOKIE);
  return NextResponse.json({ ok: true, redirect: `/checkout/confirmation/${result.accessToken}` });
}
