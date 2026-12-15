import type { Metadata } from "next";
import { PageHeader, PageShell, StoreTrustStrip } from "@/components/site/chrome";
import { SavedList } from "@/components/site/saved-list";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Checkout"
        title="Your cart"
        text="Confirm quantities, then continue to delivery and online payment. No cash / COD."
      />
      <StoreTrustStrip className="mt-6" />
      <div className="mt-6 sm:mt-7">
        <SavedList mode="cart" />
      </div>
    </PageShell>
  );
}
