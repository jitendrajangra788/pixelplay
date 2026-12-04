"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { getAccount } from "@/lib/account";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { shippingFor } from "@/lib/shipping";
import { checkoutSchema } from "@/lib/validators";

function orderLines(raw: FormDataEntryValue | null) {
  return String(raw ?? "")
    .split(",")
    .slice(0, 40)
    .flatMap((part) => {
      const [id, qtyRaw] = part.split(":");
      const quantity = Number(qtyRaw);
      if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return [];
      return [{ id, quantity }];
    });
}

export async function startCheckout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = checkoutSchema.safeParse({
    email: formData.get("email"),
    shippingName: formData.get("shippingName"),
    phone: formData.get("phone"),
    address1: formData.get("address1"),
    address2: formData.get("address2") ?? "",
    city: formData.get("city"),
    region: formData.get("region"),
    postalCode: formData.get("postalCode"),
    country: formData.get("country"),
  });
  if (!parsed.success) return fail("Check the delivery details.", fieldErrors(parsed.error.issues));

  const lines = orderLines(formData.get("lines"));
  const puzzles = lines.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: lines.map((line) => line.id) }, published: true, category: { active: true }, priceCents: { gt: 0 } },
        select: { id: true, name: true, priceCents: true },
      })
    : [];
  const priced = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  const items = lines.flatMap((line) => {
    const puzzle = priced.get(line.id);
    return puzzle ? [{ puzzleId: puzzle.id, title: puzzle.name, priceCents: puzzle.priceCents, quantity: line.quantity }] : [];
  });
  if (!items.length) return fail("Add a priced puzzle before checkout.");

  const account = await getAccount();
  const subtotal = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const shippingCents = shippingFor(subtotal);
  const order = await prisma.shopOrder.create({
    data: {
      userId: account?.id,
      email: account?.email || parsed.data.email.toLowerCase(),
      shippingName: parsed.data.shippingName,
      phone: parsed.data.phone,
      address1: parsed.data.address1,
      address2: parsed.data.address2 ?? "",
      city: parsed.data.city,
      region: parsed.data.region,
      postalCode: parsed.data.postalCode,
      country: parsed.data.country,
      shippingCents,
      totalCents: subtotal + shippingCents,
      status: "pending",
      items: { create: items },
    },
  });

  const jar = await cookies();
  jar.set(CHECKOUT_COOKIE, order.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
  redirect("/checkout/pay");
}

const PAY_METHODS = new Set(["upi", "card", "netbanking", "wallet"]);

export async function confirmPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const orderId = String(formData.get("orderId") ?? "");
  const method = String(formData.get("method") ?? "card");
  const brand = String(formData.get("brand") ?? "").trim();
  const last4 = String(formData.get("last4") ?? "").trim();
  const jar = await cookies();
  if (jar.get(CHECKOUT_COOKIE)?.value !== orderId) return fail("This checkout expired. Start again from the cart.");
  if (!PAY_METHODS.has(method) || brand.length < 2 || brand.length > 40 || !/^[A-Za-z0-9X]{4}$/.test(last4)) {
    return fail("That payment method could not be accepted.");
  }

  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return fail("This checkout expired. Start again from the cart.");
  if (order.status === "paid") redirect(`/checkout/confirmation/${order.accessToken}`);

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      status: "paid",
      paymentMethod: method,
      paymentBrand: brand,
      paymentLast4: last4,
      paidAt: new Date(),
    },
  });
  jar.delete(CHECKOUT_COOKIE);
  redirect(`/checkout/confirmation/${order.accessToken}`);
}
