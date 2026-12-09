import type { Metadata } from "next";
import { getSettings } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping rates, delivery, and how easy returns work at A3 IQ Puzzles.",
};

export default async function ShippingPage() {
  const settings = await getSettings();
  const freeAt = formatMoney(settings.freeShippingCents);
  const flat = formatMoney(settings.flatShippingCents);

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold text-[#172044] sm:text-4xl">Shipping & Returns</h1>
      <div className="mt-6 space-y-4 leading-7 text-[#5d6b88]">
        <p>
          Orders from {settings.siteName} ship after payment is confirmed. Delivery is to the name and address entered at checkout.
        </p>
        <p>
          Shipping is free on orders of {freeAt} or more. Smaller orders pay a flat {flat} shipping charge, shown before you pay.
        </p>
        {settings.shippingPolicy.trim() ? (
          <p className="whitespace-pre-line">{settings.shippingPolicy}</p>
        ) : null}
        {settings.returnsPolicy.trim() ? (
          <p className="whitespace-pre-line">{settings.returnsPolicy}</p>
        ) : (
          <>
            <p>
              Easy returns: if a puzzle arrives damaged, incomplete, or is not the piece you ordered, write to{" "}
              <a className="text-[#9a7428]" href={`mailto:${settings.contactEmail}`}>
                {settings.contactEmail}
              </a>{" "}
              within 7 days of delivery. Include your order number and a photo of the piece. We will replace it or refund the puzzle price once we confirm the problem. Return shipping on a damaged or wrong item is on us.
            </p>
            <p>Opened solution guides and downloaded PDFs are not returnable. Change-of-mind returns need the puzzle unused, in its original packing, and are accepted within those same 7 days.</p>
          </>
        )}
      </div>
    </article>
  );
}
