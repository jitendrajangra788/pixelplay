"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { getAccount } from "@/lib/account";
import { notifyPaidOrder } from "@/lib/admin-notifications";
import { CHECKOUT_COOKIE } from "@/lib/checkout-cookie";
import { prisma } from "@/lib/db";
import { evaluatePromo, incrementPromoUsage } from "@/lib/promos";
import { shippingFor } from "@/lib/shipping";
import { enabledPaymentMethods, getStoreCommerce } from "@/lib/store-config";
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
    promoCode: formData.get("promoCode") ?? "",
  });
  if (!parsed.success) return fail("Check the delivery details.", fieldErrors(parsed.error.issues));

  const lines = orderLines(formData.get("lines"));
  const puzzles = lines.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: lines.map((line) => line.id) }, published: true, category: { active: true }, priceCents: { gt: 0 } },
        select: {
          id: true,
          name: true,
          priceCents: true,
          trackInventory: true,
          stockQty: true,
          allowBackorder: true,
        },
      })
    : [];
  const priced = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  const unavailable: string[] = [];
  const items = lines.flatMap((line) => {
    const puzzle = priced.get(line.id);
    if (!puzzle) return [];
    if (puzzle.trackInventory && puzzle.stockQty < line.quantity && !puzzle.allowBackorder) {
      unavailable.push(puzzle.name);
      return [];
    }
    return [{ puzzleId: puzzle.id, title: puzzle.name, priceCents: puzzle.priceCents, quantity: line.quantity }];
  });
  if (unavailable.length) {
    return fail(`Out of stock: ${unavailable.slice(0, 3).join(", ")}${unavailable.length > 3 ? "…" : ""}`);
  }
  if (!items.length) return fail("Add a priced puzzle before checkout.");

  const account = await getAccount();
  const email = account?.email || parsed.data.email.toLowerCase();
  const subtotal = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const commerce = await getStoreCommerce();
  const promoRaw = (parsed.data.promoCode ?? "").trim();
  let shippingCents = shippingFor(subtotal, commerce);
  let discountCents = 0;
  let promoCode = "";

  if (promoRaw) {
    const promo = await evaluatePromo({ code: promoRaw, subtotalCents: subtotal, email, rates: commerce });
    if (!promo.ok) return fail(promo.message, { promoCode: promo.message });
    discountCents = promo.discountCents;
    shippingCents = promo.shippingCents;
    promoCode = promo.code;
  }

  const order = await prisma.shopOrder.create({
    data: {
      userId: account?.id,
      email,
      shippingName: parsed.data.shippingName,
      phone: parsed.data.phone,
      address1: parsed.data.address1,
      address2: parsed.data.address2 ?? "",
      city: parsed.data.city,
      region: parsed.data.region,
      postalCode: parsed.data.postalCode,
      country: parsed.data.country,
      shippingCents,
      discountCents,
      promoCode,
      totalCents: Math.max(0, subtotal - discountCents) + shippingCents,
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

export async function confirmPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const orderId = String(formData.get("orderId") ?? "");
  const method = String(formData.get("method") ?? "card");
  const brand = String(formData.get("brand") ?? "").trim();
  const last4 = String(formData.get("last4") ?? "").trim();
  const jar = await cookies();
  if (jar.get(CHECKOUT_COOKIE)?.value !== orderId) return fail("This checkout expired. Start again from the cart.");
  const commerce = await getStoreCommerce();
  const allowed = new Set(enabledPaymentMethods(commerce));
  if (!(allowed as Set<string>).has(method) || brand.length < 2 || brand.length > 40 || !/^[A-Za-z0-9X]{4}$/.test(last4)) {
    return fail("That payment method could not be accepted.");
  }

  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { items: { select: { puzzleId: true, quantity: true, title: true } } },
  });
  if (!order) return fail("This checkout expired. Start again from the cart.");
  if (order.status === "paid") redirect(`/checkout/confirmation/${order.accessToken}`);
  if (order.status !== "pending") return fail("This checkout can no longer be paid. Start again from the cart.");

  const puzzleIds = [...new Set(order.items.map((item) => item.puzzleId).filter(Boolean))] as string[];
  const stockRows = puzzleIds.length
    ? await prisma.puzzle.findMany({
        where: { id: { in: puzzleIds } },
        select: { id: true, name: true, trackInventory: true, stockQty: true, allowBackorder: true },
      })
    : [];
  const stockMap = new Map(stockRows.map((row) => [row.id, row]));
  for (const item of order.items) {
    if (!item.puzzleId) continue;
    const puzzle = stockMap.get(item.puzzleId);
    if (!puzzle?.trackInventory) continue;
    if (puzzle.stockQty < item.quantity && !puzzle.allowBackorder) {
      return fail(`${puzzle.name} is out of stock. Update your cart and try again.`);
    }
  }

  if (order.promoCode) {
    const promo = await evaluatePromo({
      code: order.promoCode,
      subtotalCents: Math.max(0, order.totalCents - order.shippingCents + order.discountCents),
      email: order.email,
    });
    if (!promo.ok) return fail(promo.message, { promoCode: promo.message });
  }

  const paid = await prisma.$transaction(async (tx) => {
    const claimed = await tx.shopOrder.updateMany({
      where: { id: order.id, status: "pending" },
      data: {
        status: "paid",
        paymentMethod: method,
        paymentBrand: brand,
        paymentLast4: last4,
        paidAt: new Date(),
      },
    });
    if (claimed.count !== 1) return { ok: false as const, reason: "claimed" as const };

    for (const item of order.items) {
      if (!item.puzzleId) continue;
      const puzzle = stockMap.get(item.puzzleId);
      if (!puzzle?.trackInventory) continue;
      if (puzzle.allowBackorder) {
        await tx.puzzle.update({
          where: { id: item.puzzleId },
          data: { stockQty: { decrement: item.quantity } },
        });
        continue;
      }
      const decremented = await tx.puzzle.updateMany({
        where: { id: item.puzzleId, stockQty: { gte: item.quantity } },
        data: { stockQty: { decrement: item.quantity } },
      });
      if (decremented.count !== 1) {
        throw new Error(`STOCK:${puzzle.name}`);
      }
    }
    return { ok: true as const };
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message.startsWith("STOCK:")) {
      return { ok: false as const, reason: "stock" as const, name: error.message.slice(6) };
    }
    throw error;
  });

  if (!paid.ok) {
    if (paid.reason === "stock") {
      return fail(`${paid.name} is out of stock. Update your cart and try again.`);
    }
    const again = await prisma.shopOrder.findUnique({ where: { id: order.id }, select: { status: true, accessToken: true } });
    if (again?.status === "paid") redirect(`/checkout/confirmation/${again.accessToken}`);
    return fail("This checkout was already processed. Check your confirmation email or cart.");
  }

  if (order.promoCode) await incrementPromoUsage(order.promoCode);
  await notifyPaidOrder({
    id: order.id,
    email: order.email,
    totalCents: order.totalCents,
    shippingName: order.shippingName,
  }).catch(() => undefined);
  if (commerce.orderNotifyEmail) {
    console.info(`[order-notify] ${commerce.orderNotifyEmail} · order ${order.id} paid · ${order.totalCents} cents`);
  }

  revalidateTag("home", "max");
  revalidatePath("/puzzles");
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/orders");
  jar.delete(CHECKOUT_COOKIE);
  redirect(`/checkout/confirmation/${order.accessToken}`);
}
