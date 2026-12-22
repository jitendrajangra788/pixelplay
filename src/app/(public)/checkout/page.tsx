import type { Metadata } from "next";
import { CheckoutForm } from "@/components/site/checkout-form";
import { getAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import { getStoreCommerce } from "@/lib/store-config";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [account, commerce] = await Promise.all([getAccount(), getStoreCommerce()]);
  const defaultAddress = account
    ? await prisma.userAddress.findFirst({
        where: { userId: account.id, isDefault: true },
        select: { name: true, phone: true, address1: true, address2: true, city: true, region: true, postalCode: true, country: true },
      })
    : null;
  return (
    <CheckoutForm
      defaults={
        account
          ? { email: account.email, name: account.name, phone: account.phone, address: account.address }
          : null
      }
      savedAddress={defaultAddress}
      rates={{
        freeShippingCents: commerce.freeShippingCents,
        flatShippingCents: commerce.flatShippingCents,
      }}
      bundle={{ minQty: commerce.bundleMinQty, percent: commerce.bundleDiscountPercent }}
      taxNote={commerce.taxEnabled ? `Tax note: default ${commerce.defaultTaxPercent}% (display only).` : undefined}
    />
  );
}
