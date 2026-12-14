import type { Metadata } from "next";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping rates, delivery, and returns at A3 IQ Puzzles.",
};

export default async function ShippingPage() {
  const settings = await getSettings();
  const freeAt = formatMoney(settings.freeShippingCents);
  const flat = formatMoney(settings.flatShippingCents);

  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Policy"
        title="Shipping & returns"
        text="When we ship, what it costs, and how returns work if something goes wrong."
      />
      <SurfaceCard className="mt-8 space-y-4 p-6 leading-7 text-[#b7aea0] sm:mt-10 sm:p-8">
        <p>Orders from {settings.siteName} ship after payment is confirmed, to the name and address you enter at checkout.</p>
        <p>
          {settings.flatShippingCents <= 0
            ? "Shipping is free on every order."
            : `Shipping is free on orders of ${freeAt} or more. Smaller orders include a flat ${flat} fee, shown before you pay.`}
        </p>
        {settings.shippingPolicy.trim() ? <p className="whitespace-pre-line">{settings.shippingPolicy}</p> : null}
        {settings.returnsPolicy.trim() ? (
          <p className="whitespace-pre-line">{settings.returnsPolicy}</p>
        ) : (
          <>
            <p>
              If a puzzle arrives damaged, incomplete, or is not what you ordered, email{" "}
              <a className="text-[#e8d48a] transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
                {settings.contactEmail}
              </a>{" "}
              within 7 days of delivery with your order number and a photo. We will replace it or refund the puzzle price once we
              confirm the issue. Return shipping on damaged or wrong items is on us.
            </p>
            <p>
              Opened solution guides and downloaded PDFs cannot be returned. Change-of-mind returns need the puzzle unused in
              original packing, within the same 7-day window.
            </p>
          </>
        )}
      </SurfaceCard>
    </PageShell>
  );
}