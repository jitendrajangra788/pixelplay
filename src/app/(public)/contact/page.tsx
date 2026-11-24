import type { Metadata } from "next";
import { Container, PageHero } from "@/components/site/chrome";
import { ContactForm } from "@/components/site/contact-form";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send a note to the Nexora studio.",
};

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHero eyebrow="Inbox" title="Contact us" text="Ask about an order, a puzzle, or a solution. The message is saved for the shop to read." />
      <Container className="grid gap-8 py-12 lg:grid-cols-[0.8fr_1.2fr]">
        <aside className="h-fit rounded-3xl border border-[#e7e9f2] bg-white p-6">
          <h2 className="font-display text-2xl text-[#172044]">Shop</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-[#5d6b88]">Email</dt>
              <dd>
                <a className="text-[#172044] hover:text-[#5125D5]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[#5d6b88]">Phone</dt>
              <dd>
                <a className="text-[#172044] hover:text-[#5125D5]" href={`tel:${settings.contactPhone}`}>
                  {settings.contactPhone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[#5d6b88]">Address</dt>
              <dd className="text-[#172044]">{settings.contactAddress}</dd>
            </div>
          </dl>
        </aside>
        <ContactForm />
      </Container>
    </>
  );
}
