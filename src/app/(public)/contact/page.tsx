import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/site/contact-form";
import { SocialIconRow, socialLinksFromSettings } from "@/components/site/social-icons";
import { WhatsAppIcon } from "@/components/site/whatsapp-float";
import { prisma } from "@/lib/db";
import { contentOf, parseLines } from "@/lib/page-content";
import { getSettings } from "@/lib/queries";
import { WHATSAPP_DEFAULT_MESSAGE, whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact" },
  description: "Questions about a puzzle or an order? Call, WhatsApp or email the A3 IQ Puzzle studio in Jaipur.",
};

const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export default async function ContactPage() {
  const [settings, faqs] = await Promise.all([
    getSettings(),
    prisma.faq.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 4 }),
  ]);
  const email = settings.contactEmail || "a3iqpuzzle@gmail.com";
  const phone = settings.contactPhone || "+91 6367964540";
  const wa = settings.discord.includes("wa.me")
    ? settings.discord
    : whatsappLink(settings.whatsappNumber || settings.contactPhone, WHATSAPP_DEFAULT_MESSAGE);
  const address = settings.contactAddress;
  const title = contentOf(settings, "contactTitle");
  const titleWords = title.trim().split(/\s+/);
  const titleLast = titleWords.length > 1 ? titleWords.pop() : "";
  const intro = contentOf(settings, "contactIntro");
  const response = contentOf(settings, "contactResponse");
  const hours = contentOf(settings, "contactHours");
  const notes = parseLines(contentOf(settings, "contactNotes"));
  const mapsQuery = encodeURIComponent(address || "Jaipur, Rajasthan");
  const socials = socialLinksFromSettings(settings);

  const channels: { title: string; value: string; action: string; href: string; external?: boolean; icon: ReactNode; accent?: string }[] = [
    {
      title: "Call us",
      value: phone,
      action: "Call now",
      href: `tel:+${digitsOnly(phone).length === 10 ? `91${digitsOnly(phone)}` : digitsOnly(phone)}`,
      icon: (
        <svg {...iconProps} className="h-6 w-6">
          <path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
        </svg>
      ),
    },
    ...(wa
      ? [
          {
            title: "WhatsApp",
            value: "Quick replies on chat",
            action: "Start chat",
            href: wa,
            external: true,
            accent: "text-[#25d366] bg-[#25d366]/12 ring-[#25d366]/30",
            icon: <WhatsAppIcon className="h-6 w-6" />,
          },
        ]
      : []),
    {
      title: "Email",
      value: email,
      action: "Send email",
      href: `mailto:${email}`,
      icon: (
        <svg {...iconProps} className="h-6 w-6">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      ),
    },
    {
      title: "Visit studio",
      value: "Jaipur, Rajasthan",
      action: "Get directions",
      href: `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`,
      external: true,
      icon: (
        <svg {...iconProps} className="h-6 w-6">
          <path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      ),
    },
  ];

  return (
    <div className="relative overflow-hidden bg-[#08090B] text-[#F5F3EB]">
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-6rem] h-80 w-[38rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[#D4AF37]/18 blur-3xl" />
        </div>
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-8 pt-10 text-center sm:px-6 sm:pb-10 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f0d56a] sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f0d56a]" aria-hidden="true" />
            Contact us
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-syne)] text-[2.15rem] font-bold leading-[1.1] text-[#F5F3EB] sm:text-5xl lg:text-[3.4rem]">
            {titleWords.join(" ")} {titleLast ? <span className="lux-gold-text">{titleLast}</span> : null}
          </h1>
          {intro ? <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-7 text-[#c9c2b4]">{intro}</p> : null}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {response ? (
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                {response}
              </p>
            ) : null}
            {hours ? (
              <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-semibold text-[#f0d56a]">
                <svg {...iconProps} className="h-3.5 w-3.5">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" />
                </svg>
                {hours}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {channels.map((channel) => (
            <li key={channel.title} className="min-w-0">
              <a
                href={channel.href}
                {...(channel.external ? { target: "_blank", rel: "noreferrer" } : {})}
                className="lux-card group flex h-full flex-col rounded-2xl p-4 active:scale-[0.98] sm:p-5"
              >
                <span
                  className={`grid h-11 w-11 place-items-center rounded-xl ring-1 sm:h-12 sm:w-12 ${
                    channel.accent ?? "bg-gradient-to-b from-[#D4AF37]/25 to-[#D4AF37]/5 text-[#f0d56a] ring-[#D4AF37]/30"
                  }`}
                >
                  {channel.icon}
                </span>
                <span className="mt-3 text-sm font-semibold text-[#F5F3EB] sm:mt-4 sm:text-base">{channel.title}</span>
                <span className="mt-0.5 break-words text-xs leading-5 text-[#9a9080] sm:text-sm">
                  {channel.value.includes("@") ? (
                    <>
                      {channel.value.split("@")[0]}@<wbr />
                      {channel.value.split("@").slice(1).join("@")}
                    </>
                  ) : (
                    channel.value
                  )}
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-[#D4AF37] sm:text-sm">
                  {channel.action}
                  <span aria-hidden="true" className="transition group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <section className="mx-auto grid w-full max-w-6xl gap-5 px-4 pt-10 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-6">
        <div id="message" className="lux-card relative scroll-mt-24 overflow-hidden rounded-3xl p-5 sm:p-8">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#f0d56a] via-[#D4AF37]/50 to-transparent" />
          <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold text-[#F5F3EB] sm:text-2xl">
            Send us a <span className="lux-gold-text">message</span>
          </h2>
          <p className="mb-6 mt-1 text-sm text-[#9a9080]">Fill in the form and the studio will get back to you by email.</p>
          <ContactForm whatsappHref={wa} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="lux-card overflow-hidden rounded-3xl">
            <iframe
              title="A3 IQ Puzzle studio on the map"
              src={`https://www.google.com/maps?q=${mapsQuery}&output=embed`}
              className="block h-56 w-full border-0 grayscale-[35%] invert-[8%] sm:h-64"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="p-5">
              <h3 className="text-sm font-semibold text-[#F5F3EB]">Studio & pickup address</h3>
              <p className="mt-1.5 text-sm leading-6 text-[#bdb7aa]">{address || "Jaipur, Rajasthan, India"}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#D4AF37] hover:underline"
              >
                View in Google Maps <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="lux-card rounded-3xl p-5">
            {notes.length ? (
              <>
                <h3 className="text-sm font-semibold text-[#F5F3EB]">Good to know</h3>
                <ul className="mt-3 space-y-2.5 text-sm text-[#bdb7aa]">
                  {notes.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] text-[10px] font-bold text-[#14110a]">
                        ✓
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {socials.length ? (
              <div className={notes.length ? "mt-5 border-t border-[#D4AF37]/10 pt-4" : ""}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#8a8276]">Follow the studio</p>
                <SocialIconRow items={socials} />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {faqs.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
              <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">
                Quick <span className="lux-gold-text">answers</span>
              </h2>
              <p className="mt-1.5 text-sm text-[#bdb7aa]">Your question might already be answered here.</p>
            </div>
            <Link
              href="/faq"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/10 sm:text-sm"
            >
              All FAQs <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {faqs.map((faq) => (
              <details key={faq.id} className="lux-card group h-fit rounded-2xl">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <h3 className="min-w-0 text-sm font-semibold text-[#F5F3EB]">{faq.question}</h3>
                  <span
                    aria-hidden="true"
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D4AF37]/12 text-[#D4AF37] transition group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="whitespace-pre-line px-5 pb-5 text-sm leading-6 text-[#b7aea0]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      ) : (
        <div className="pb-14 sm:pb-20" />
      )}
    </div>
  );
}
