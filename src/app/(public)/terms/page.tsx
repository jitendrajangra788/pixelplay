import type { Metadata } from "next";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const settings = await getSettings();
  return (
    <PageShell narrow>
      <PageHeader eyebrow="Legal" title="Terms & Conditions" text="How browsing, checkout, payments, and exchanges work." />
      <SurfaceCard className="mt-8 space-y-4 p-6 leading-7 text-[#b7aea0] sm:mt-10 sm:p-8">
        <p>
          This website is operated by <strong className="font-semibold text-[#d7cfc2]">{settings.siteName}</strong> (legal
          business name). Photos, videos, and stories here are published so visitors can explore the catalog. Puzzle pages show
          the same products you can add to cart.
        </p>
        <p>
          Checkout creates a real order. Shipping rates, free-shipping thresholds, and online payment options follow the store
          settings at the time you pay.
        </p>
        <p>
          <strong className="font-semibold text-[#d7cfc2]">Payment:</strong> We accept online payment only (UPI, card,
          netbanking, or wallet as shown at checkout).{" "}
          <strong className="font-semibold text-[#d7cfc2]">Cash on delivery (COD) and cash payment are not available.</strong>{" "}
          Orders ship only after payment is confirmed online.
        </p>
        <p>
          <strong className="font-semibold text-[#d7cfc2]">Returns & exchange:</strong>{" "}
          <strong className="font-semibold text-[#d7cfc2]">We do not offer returns or refunds.</strong> Eligible issues may be
          resolved by <strong className="font-semibold text-[#d7cfc2]">exchange only</strong> (same or equivalent product),
          subject to our Shipping & returns policy — for example damaged, incomplete, or wrong item on delivery. Contact us
          promptly with your order number and photos.
        </p>
        <p>
          Your cart and wishlist live in this browser until you check out. Promo codes and taxes appear at checkout according to
          current store rules.
        </p>
        <p>
          Spot something that should be corrected? Contact{" "}
          <a className="text-[#e8d48a] transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
            {settings.contactEmail}
          </a>
          .
        </p>
      </SurfaceCard>
    </PageShell>
  );
}
