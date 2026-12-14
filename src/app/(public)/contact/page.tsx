import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader, PageShell } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about a puzzle or order? Send us a note.",
};

export default async function ContactPage() {
  const settings = await getSettings();

  return (
    <PageShell>
      <div className="grid gap-8 sm:gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-12">
        <div>
          <PageHeader
            eyebrow="Help"
            title="Contact"
            text="Questions about a puzzle or an order? Send us a note — we usually reply within one business day."
          />
          <dl className="mt-8 space-y-4 text-sm">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Email</dt>
              <dd className="mt-1.5">
                <a className="break-all text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail || "hello@a3iq.gg"}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Phone</dt>
              <dd className="mt-1.5">
                <a className="text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`tel:${settings.contactPhone}`}>
                  {settings.contactPhone || "+91 00000 00000"}
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <ContactForm />
      </div>
    </PageShell>
  );
}
