import type { Metadata } from "next";
import { CheckoutForm } from "@/components/site/checkout-form";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const account = await getAccount();
  return (
    <CheckoutForm
      defaults={
        account
          ? { email: account.email, name: account.name, phone: account.phone, address: account.address }
          : null
      }
    />
  );
}
