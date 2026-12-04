import type { Metadata } from "next";
import { SavedList } from "@/components/site/saved-list";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">Your cart</h1>
      <p className="mt-2 text-sm text-neutral-500">Confirm quantities, then continue to delivery and payment gateway.</p>
      <div className="mt-8">
        <SavedList mode="cart" />
      </div>
    </div>
  );
}
