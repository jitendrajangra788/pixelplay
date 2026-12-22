import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageShell, PolicyCard, StoreTrustStrip } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";
import { storeGhostClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default async function TermsPage() {
  const settings = await getSettings();
  return (
    <PageShell>
      <StoreTrustStrip className="mb-8 sm:mb-10" />
      <PageHeader
        eyebrow="Legal"
        title="Terms & Conditions"
        text="How browsing, checkout, payments, and exchanges work."
        actions={
          <Link href="/shipping" className={storeGhostClass}>
            Shipping & returns
          </Link>
        }
      />
      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-2">
        <PolicyCard title="Using this site">
          <p>
            This website is operated by <strong className="font-semibold text-[#d7cfc2]">{settings.siteName}</strong> (legal
            business name). Photos, videos, and stories here are published so visitors can explore the catalog. Puzzle pages show
            the same products you can add to cart.
          </p>
        </PolicyCard>
        <PolicyCard title="Checkout">
          <p>
            Checkout creates a real order. Shipping rates, free-shipping thresholds, and online payment options follow the store
            settings at the time you pay.
          </p>
          <p>Your cart and wishlist live in this browser until you check out. Promo codes and taxes appear according to current store rules.</p>
        </PolicyCard>
        <PolicyCard title="Payment">
          <p>
            We accept online payment only (UPI, card, netbanking, or wallet as shown at checkout).{" "}
            <strong className="font-semibold text-[#d7cfc2]">Cash on delivery (COD) and cash payment are not available.</strong>{" "}
            Orders ship only after payment is confirmed online.
          </p>
        </PolicyCard>
        <PolicyCard title="Returns & exchange">
          <p>
            <strong className="font-semibold text-[#d7cfc2]">We do not offer returns or refunds.</strong> Eligible issues may be
            resolved by <strong className="font-semibold text-[#d7cfc2]">exchange only</strong> (same or equivalent product),
            subject to our Shipping & returns policy — for example damaged, incomplete, or wrong item on delivery. Contact us
            promptly with your order number and photos.
          </p>
          <p>
            Spot something that should be corrected? Contact{" "}
            <a className="text-[#e8d48a] underline underline-offset-2 transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
              {settings.contactEmail}
            </a>
            .
          </p>
        </PolicyCard>
      </div>
    </PageShell>
  );
}
