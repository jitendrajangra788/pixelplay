import type { Metadata } from "next";
import { PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const settings = await getSettings();
  return (
    <PageShell narrow>
      <PageHeader eyebrow="Legal" title="Privacy Policy" text="What we collect when you contact us or place an order." />
      <SurfaceCard className="mt-8 space-y-4 p-6 leading-7 text-[#b7aea0] sm:mt-10 sm:p-8">
        <p>
          This privacy policy applies to <strong className="font-semibold text-[#d7cfc2]">{settings.siteName}</strong> (legal
          business name). When you use the contact form or newsletter, we store your name and email so we can reply. We do not
          sell this information.
        </p>
        <p>
          Orders keep shipping details and payment metadata needed to fulfill your purchase. Card numbers are handled by the
          payment provider — we do not store them.
        </p>
        <p>Your cart and wishlist stay in this browser only. They are not saved to our servers unless you check out.</p>
        <p>
          Questions about this policy? Email{" "}
          <a className="text-[#e8d48a] transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
            {settings.contactEmail}
          </a>
          .
        </p>
      </SurfaceCard>
    </PageShell>
  );
}