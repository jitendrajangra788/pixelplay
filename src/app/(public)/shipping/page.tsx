import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageShell, PolicyCard, StoreTrustStrip } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  alternates: { canonical: "/shipping" },
  description: "Shipping rates, delivery, exchange-only policy, and online payment at A3 IQ Puzzle.",
};

export default async function ShippingPage() {
  const settings = await getSettings();
  const freeAt = formatMoney(settings.freeShippingCents);
  const flat = formatMoney(settings.flatShippingCents);

  return (
    <PageShell>
      <StoreTrustStrip className="mb-8 sm:mb-10" />
      <PageHeader
        eyebrow="Policy"
        title="Shipping & returns"
        text="When we ship, what it costs, and our exchange-only policy — no returns, no cash payment."
        actions={
          <>
            <Link href="/puzzles" className={storeButtonClass}>
              Shop puzzles
            </Link>
            <Link href="/contact" className={storeGhostClass}>
              Contact studio
            </Link>
          </>
        }
      />

      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-2">
        <PolicyCard title="Payment & dispatch">
          <p>
            Orders from {settings.siteName} ship after <strong className="font-semibold text-[#d7cfc2]">online payment</strong>{" "}
            is confirmed, to the name and address you enter at checkout.
          </p>
          <p>
            <strong className="font-semibold text-[#d7cfc2]">Cash on delivery and cash payment are not accepted.</strong>
          </p>
        </PolicyCard>

        <PolicyCard title="Shipping rates">
          <p>
            {settings.flatShippingCents <= 0
              ? "Shipping is free on every order."
              : `Shipping is free on orders of ${freeAt} or more. Smaller orders include a flat ${flat} fee, shown before you pay.`}
          </p>
          {settings.shippingPolicy.trim() ? <p className="whitespace-pre-line">{settings.shippingPolicy}</p> : null}
        </PolicyCard>

        <PolicyCard title="Exchange only" className="lg:col-span-2">
          {settings.returnsPolicy.trim() ? (
            <p className="whitespace-pre-line">{settings.returnsPolicy}</p>
          ) : (
            <>
              <p>
                <strong className="font-semibold text-[#d7cfc2]">No returns or refunds.</strong> We only offer{" "}
                <strong className="font-semibold text-[#d7cfc2]">exchange</strong> when a puzzle arrives damaged, incomplete, or
                is not what you ordered. Email{" "}
                <a className="text-[#e8d48a] underline underline-offset-2 transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a>{" "}
                within 7 days of delivery with your order number and clear photos.
              </p>
              <p>
                After we confirm the issue, we will arrange an exchange for the same or an equivalent product. Change-of-mind
                purchases, opened packaging without a defect, and downloaded solution PDFs are not eligible for exchange or
                refund.
              </p>
            </>
          )}
        </PolicyCard>
      </div>
    </PageShell>
  );
}
