import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader, PageShell, StoreTrustStrip, SurfaceCard } from "@/components/site/chrome";
import { SocialIconRow, socialLinksFromSettings } from "@/components/site/social-icons";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact" },
  description: "Questions about a puzzle or order? Send us a note.",
};

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function whatsappHref(phone: string, discordOrWa: string) {
  if (discordOrWa.includes("wa.me")) return discordOrWa;
  const digits = digitsOnly(phone);
  if (!digits) return "";
  const withCountry = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}

export default async function ContactPage() {
  const settings = await getSettings();
  const wa = whatsappHref(settings.contactPhone, settings.discord);
  const socials = socialLinksFromSettings(settings);

  return (
    <PageShell>
      <StoreTrustStrip className="mb-8 sm:mb-10" />
      <div className="grid gap-8 sm:gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-12">
        <div>
          <PageHeader
            eyebrow="Help"
            title="Contact"
            text="Questions about a puzzle or an order? Send us a note — we usually reply within one business day."
          />
          <dl className="mt-8 space-y-3 text-sm">
            <div className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3.5 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8276]">Email</dt>
              <dd className="mt-1.5">
                <a className="inline-flex min-h-10 items-center break-all text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail || "a3iqpuzzle@gmail.com"}
                </a>
              </dd>
            </div>
            <div className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3.5 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8276]">Phone</dt>
              <dd className="mt-1.5">
                <a className="inline-flex min-h-10 items-center text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`tel:${digitsOnly(settings.contactPhone) || settings.contactPhone}`}>
                  {settings.contactPhone || "+91 6367964540"}
                </a>
              </dd>
            </div>
            {wa ? (
              <div className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3.5 py-3">
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8276]">WhatsApp</dt>
                <dd className="mt-1.5">
                  <a className="inline-flex min-h-10 items-center text-[#d7cfc2] transition hover:text-[#e8d48a]" href={wa} target="_blank" rel="noreferrer">
                    Chat on WhatsApp
                  </a>
                </dd>
              </div>
            ) : null}
            <div className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3.5 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8276]">Pickup address</dt>
              <dd className="mt-1.5 max-w-sm leading-6 text-[#d7cfc2]">{settings.contactAddress}</dd>
            </div>
            {socials.length ? (
              <div className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3.5 py-3">
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8276]">Social</dt>
                <dd className="mt-2.5">
                  <SocialIconRow items={socials} />
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <SurfaceCard className="relative overflow-hidden p-4 sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#c9a227] to-transparent" />
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c9a227]">Send a message</p>
          <ContactForm />
        </SurfaceCard>
      </div>
    </PageShell>
  );
}
