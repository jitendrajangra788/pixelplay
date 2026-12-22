import { prisma } from "@/lib/db";
import { shippingFor, type ShippingRates } from "@/lib/shipping";
import { getStoreCommerce } from "@/lib/store-config";

export type PromoType = "percent" | "fixed" | "free_shipping";

export type PromoEval = {
  ok: true;
  code: string;
  label: string;
  type: PromoType;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  message: string;
} | {
  ok: false;
  message: string;
};

function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function parsePromoType(value: string): PromoType {
  if (value === "fixed" || value === "free_shipping") return value;
  return "percent";
}

export async function evaluatePromo(input: {
  code: string;
  subtotalCents: number;
  email?: string;
  rates?: ShippingRates;
  excludeOrderId?: string;
}): Promise<PromoEval> {
  const code = normalizeCode(input.code);
  if (!code) return { ok: false, message: "Enter a promo code." };
  if (input.subtotalCents <= 0) return { ok: false, message: "Add priced items before applying a promo." };

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo || !promo.active) return { ok: false, message: "That promo code is not valid." };

  const now = new Date();
  if (promo.startsAt && promo.startsAt > now) return { ok: false, message: "That promo has not started yet." };
  if (promo.endsAt && promo.endsAt < now) return { ok: false, message: "That promo has expired." };
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) {
    return { ok: false, message: "That promo has reached its usage limit." };
  }
  if (input.subtotalCents < promo.minSubtotalCents) {
    return {
      ok: false,
      message: `Spend at least ₹${(promo.minSubtotalCents / 100).toFixed(0)} to use this code.`,
    };
  }

  if (promo.oncePerEmail && input.email) {
    const prior = await prisma.shopOrder.count({
      where: {
        email: input.email.toLowerCase(),
        promoCode: code,
        status: { notIn: ["cancelled"] },
        ...(input.excludeOrderId ? { id: { not: input.excludeOrderId } } : {}),
      },
    });
    if (prior > 0) return { ok: false, message: "This promo can only be used once per email." };
  }

  const rates = input.rates ?? (await getStoreCommerce());
  const type = parsePromoType(promo.type);
  const baseShipping = shippingFor(input.subtotalCents, rates);
  let discountCents = 0;
  let shippingCents = baseShipping;

  if (type === "percent") {
    discountCents = Math.min(input.subtotalCents, Math.round((input.subtotalCents * Math.min(100, Math.max(0, promo.percentOff))) / 100));
  } else if (type === "fixed") {
    discountCents = Math.min(input.subtotalCents, Math.max(0, promo.amountCents));
  } else if (type === "free_shipping") {
    shippingCents = 0;
    discountCents = 0;
  }

  const totalCents = Math.max(0, input.subtotalCents - discountCents) + shippingCents;
  return {
    ok: true,
    code,
    label: promo.label || code,
    type,
    discountCents,
    shippingCents,
    totalCents,
    message:
      type === "free_shipping"
        ? "Free shipping applied."
        : type === "percent"
          ? `${promo.percentOff}% off applied.`
          : `₹${(discountCents / 100).toFixed(0)} off applied.`,
  };
}

export async function incrementPromoUsage(code: string) {
  const normalized = normalizeCode(code);
  if (!normalized) return;
  await prisma.promoCode.updateMany({
    where: { code: normalized },
    data: { usedCount: { increment: 1 } },
  });
}

/**
 * Automatic bundle/combo discount: when the cart holds at least
 * `bundleMinQty` items in total, `bundleDiscountPercent` comes off the
 * subtotal before any promo code is applied. 0 / 0 disables the offer.
 */
export function bundleDiscountFor(input: {
  subtotalCents: number;
  totalQty: number;
  bundleMinQty: number;
  bundleDiscountPercent: number;
}): { discountCents: number; applies: boolean } {
  const minQty = Math.max(0, Math.trunc(input.bundleMinQty));
  const percent = Math.min(100, Math.max(0, input.bundleDiscountPercent));
  if (!minQty || !percent || input.totalQty < minQty || input.subtotalCents <= 0) {
    return { discountCents: 0, applies: false };
  }
  return {
    discountCents: Math.min(input.subtotalCents, Math.round((input.subtotalCents * percent) / 100)),
    applies: true,
  };
}
