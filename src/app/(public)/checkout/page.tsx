import type { Metadata } from "next";
import { CheckoutForm } from "@/components/site/checkout-form";
import { getAccount } from "@/lib/account";
import { getStoreCommerce } from "@/lib/store-config";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [account, commerce] = await Promise.all([getAccount(), getStoreCommerce()]);
  return (
    <CheckoutForm
      defaults={
        account
          ? { email: account.email, name: account.name, phone: account.phone, address: account.address }
          : null
      }
      rates={{
        freeShippingCents: commerce.freeShippingCents,
        flatShippingCents: commerce.flatShippingCents,
      }}
      taxNote={commerce.taxEnabled ? `Tax note: default ${commerce.defaultTaxPercent}% (display only).` : undefined}
    />
  );
}
