import type { Metadata } from "next";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping rates, delivery, exchange-only policy, and online payment at A3 IQ Puzzle.",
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
        text="When we ship, what it costs, and our exchange-only policy — no returns, no cash payment."
      />
      <SurfaceCard className="mt-8 space-y-4 p-6 leading-7 text-[#b7aea0] sm:mt-10 sm:p-8">
        <p>
          Orders from {settings.siteName} ship after <strong className="font-semibold text-[#d7cfc2]">online payment</strong>{" "}
          is confirmed, to the name and address you enter at checkout.{" "}
          <strong className="font-semibold text-[#d7cfc2]">Cash on delivery and cash payment are not accepted.</strong>
        </p>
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
              <strong className="font-semibold text-[#d7cfc2]">No returns or refunds.</strong> We only offer{" "}
              <strong className="font-semibold text-[#d7cfc2]">exchange</strong> when a puzzle arrives damaged, incomplete, or
              is not what you ordered. Email{" "}
              <a className="text-[#e8d48a] transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
                {settings.contactEmail}
              </a>{" "}
              within 7 days of delivery with your order number and clear photos. After we confirm the issue, we will arrange an
              exchange for the same or an equivalent product.
            </p>
            <p>
              Change-of-mind purchases, opened packaging without a defect, and downloaded solution PDFs are not eligible for
              exchange or refund.
            </p>
          </>
        )}
      </SurfaceCard>
    </PageShell>
  );
}
