import { NextResponse } from "next/server";
import { getStoreCommerce } from "@/lib/store-config";

/** Public storefront config the cart/checkout UI needs (bundle offer, WhatsApp). */
export async function GET() {
  const commerce = await getStoreCommerce();
  return NextResponse.json(
    {
      bundleMinQty: commerce.bundleMinQty,
      bundleDiscountPercent: commerce.bundleDiscountPercent,
      freeShippingCents: commerce.freeShippingCents,
      flatShippingCents: commerce.flatShippingCents,
      whatsappNumber: commerce.whatsappNumber,
    },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
