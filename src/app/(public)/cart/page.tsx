import type { Metadata } from "next";
import { PageHeader, PageShell } from "@/components/site/chrome";
import { SavedList } from "@/components/site/saved-list";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Checkout"
        title="Your cart"
        text="Confirm quantities, then continue to delivery and payment. Sign in when adding items so orders stay on your account."
      />
      <div className="mt-8">
        <SavedList mode="cart" />
      </div>
    </PageShell>
  );
}
