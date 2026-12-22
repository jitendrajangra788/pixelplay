import type { Metadata } from "next";
import { PageHeader, PageShell, PolicyCard, StoreTrustStrip } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const settings = await getSettings();
  return (
    <PageShell>
      <StoreTrustStrip className="mb-8 sm:mb-10" />
      <PageHeader eyebrow="Legal" title="Privacy Policy" text="What we collect when you contact us or place an order." />
      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5">
        <PolicyCard title="Contact & enquiries">
          <p>
            This privacy policy applies to <strong className="font-semibold text-[#d7cfc2]">{settings.siteName}</strong> (legal
            business name). When you use the contact form, we store your name and email so we can reply. We do not sell this
            information.
          </p>
        </PolicyCard>
        <PolicyCard title="Orders & payments">
          <p>
            Orders keep shipping details and payment metadata needed to fulfill your purchase. Card numbers are handled by the
            payment provider — we do not store them.
          </p>
        </PolicyCard>
        <PolicyCard title="Browser data">
          <p>Your cart and wishlist stay in this browser only. They are not saved to our servers unless you check out.</p>
          <p>
            Questions about this policy? Email{" "}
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
