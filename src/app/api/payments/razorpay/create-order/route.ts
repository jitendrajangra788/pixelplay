import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAccount } from "@/lib/account";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { orderCode } from "@/lib/order-tracking";
import { createRazorpayOrder, getRazorpayConfig } from "@/lib/razorpay";
import { getStoreCommerce } from "@/lib/store-config";

export const runtime = "nodejs";

/** Creates (or reuses) the Razorpay order for a pending checkout. */
export async function POST(request: Request) {
  const config = await getRazorpayConfig();
  if (!config.live) {
    return NextResponse.json({ ok: false, message: "Razorpay is not configured on this store yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { orderId?: string } | null;
  const orderId = String(body?.orderId ?? "");
  if (!orderId) return NextResponse.json({ ok: false, message: "Missing order." }, { status: 400 });

  const jar = await cookies();
  const account = await getAccount();
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    select: { id: true, userId: true, email: true, totalCents: true, status: true, razorpayOrderId: true },
  });
  if (!order) return NextResponse.json({ ok: false, message: "Checkout expired." }, { status: 404 });
  const viaCookie = jar.get(CHECKOUT_COOKIE)?.value === order.id;
  const viaAccount = Boolean(account && (account.id === order.userId || account.email.toLowerCase() === order.email.toLowerCase()));
  if (!viaCookie && !viaAccount) {
    return NextResponse.json({ ok: false, message: "Checkout expired." }, { status: 401 });
  }
  if (order.status === "paid") {
    return NextResponse.json({ ok: false, message: "This order is already paid." }, { status: 409 });
  }
  if (order.status !== "pending") {
    return NextResponse.json({ ok: false, message: "This checkout can no longer be paid." }, { status: 409 });
  }

  const commerce = await getStoreCommerce();
  const currency = commerce.currency || "INR";

  if (!order.razorpayOrderId) {
    try {
      const created = await createRazorpayOrder({
        config,
        amountCents: order.totalCents,
        currency,
        receipt: `order_${order.id.slice(-12)}`,
        notes: { orderId: order.id, orderCode: orderCode(order.id) },
      });
      await prisma.shopOrder.update({ where: { id: order.id }, data: { razorpayOrderId: created.id } });
      order.razorpayOrderId = created.id;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not start Razorpay payment.";
      return NextResponse.json({ ok: false, message }, { status: 502 });
    }
  }

  return NextResponse.json({
    ok: true,
    keyId: config.keyId,
    razorpayOrderId: order.razorpayOrderId,
    amount: order.totalCents,
    currency,
    orderCode: orderCode(order.id),
  });
}
