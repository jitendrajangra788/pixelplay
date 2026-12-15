import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader, PageShell, StoreTrustStrip, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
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
  const socials = [
    settings.instagram ? { label: "Instagram", href: settings.instagram } : null,
    settings.facebook ? { label: "Facebook", href: settings.facebook } : null,
    wa ? { label: "WhatsApp", href: wa } : null,
    settings.youtube ? { label: "YouTube", href: settings.youtube } : null,
  ].filter(Boolean) as Array<{ label: string; href: string }>;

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
          <dl className="mt-8 space-y-4 text-sm">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Email</dt>
              <dd className="mt-1.5">
                <a className="break-all text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail || "a3iqpuzzle@gmail.com"}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Phone</dt>
              <dd className="mt-1.5">
                <a className="text-[#d7cfc2] transition hover:text-[#e8d48a]" href={`tel:${digitsOnly(settings.contactPhone) || settings.contactPhone}`}>
                  {settings.contactPhone || "+91 6367964540"}
                </a>
              </dd>
            </div>
            {wa ? (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">WhatsApp</dt>
                <dd className="mt-1.5">
                  <a className="text-[#d7cfc2] transition hover:text-[#e8d48a]" href={wa} target="_blank" rel="noreferrer">
                    Chat on WhatsApp
                  </a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Pickup address</dt>
              <dd className="mt-1.5 max-w-sm leading-6 text-[#d7cfc2]">{settings.contactAddress}</dd>
            </div>
            {socials.length ? (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Social</dt>
                <dd className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                  {socials.map((item) => (
                    <a key={item.label} className="text-[#d7cfc2] transition hover:text-[#e8d48a]" href={item.href} target="_blank" rel="noreferrer">
                      {item.label}
                    </a>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <SurfaceCard className="p-4 sm:p-5">
          <ContactForm />
        </SurfaceCard>
      </div>
    </PageShell>
  );
}
