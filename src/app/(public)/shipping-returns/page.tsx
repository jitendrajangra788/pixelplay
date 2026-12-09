import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping and returns for A3 IQ Puzzles.",
};

export default function ShippingReturnsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold text-[#172044] sm:text-4xl">Shipping & Returns</h1>
      <div className="mt-6 space-y-4 leading-7 text-[#5d6b88]">
        <p>Shipping and returns details will be published here.</p>
      </div>
    </article>
  );
}
