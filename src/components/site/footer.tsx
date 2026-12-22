import Link from "next/link";
import { BrandLockup } from "@/components/site/brand-lockup";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { SocialIconRow, socialLinksFromSettings } from "@/components/site/social-icons";
import type { Setting } from "@prisma/client";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/puzzles", label: "Shop puzzles" },
      { href: "/solutions", label: "Solutions" },
      { href: "/gallery", label: "Gallery" },
      { href: "/videos", label: "Videos" },
      { href: "/blog", label: "Blog" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/faq", label: "FAQ" },
      { href: "/shipping", label: "Shipping & Returns" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" },
    ],
  },
] as const;

export function Footer({ settings }: { settings: Setting }) {
  const blurb = [settings.tagline || "Challenge · Solve · Evolve", "Studio films, guides, and premium puzzles."].filter(Boolean).join(". ");
  const socials = socialLinksFromSettings(settings);
  const phoneDigits = settings.contactPhone?.replace(/\D/g, "") || "";

  return (
    <footer className="relative mt-auto border-t border-[#d4af37]/15 bg-[#050505] text-[#f3eee4] print:hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c9a227]/50 to-transparent" />
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-11 sm:gap-12 sm:px-6 sm:py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="min-w-0">
          <Link href="/" aria-label={settings.siteName} className="inline-flex">
            <BrandLockup name={settings.siteName} large light />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#9a9080]">{blurb}</p>

          {(settings.contactEmail || settings.contactPhone) && (
            <p className="mt-4 max-w-sm break-words text-sm leading-6 text-[#9a9080]">
              {settings.contactEmail ? (
                <a className="inline-flex min-h-9 items-center transition hover:text-[#e8d48a] sm:min-h-0" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a>
              ) : null}
              {settings.contactEmail && settings.contactPhone ? " · " : null}
              {settings.contactPhone ? (
                <a className="inline-flex min-h-9 items-center transition hover:text-[#e8d48a] sm:min-h-0" href={`tel:${phoneDigits || settings.contactPhone}`}>
                  {settings.contactPhone}
                </a>
              ) : null}
            </p>
          )}

          <SocialIconRow items={socials} className="mt-5" />

          <NewsletterForm />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-8 sm:contents">
          {columns.map((column) => (
            <div key={column.title} className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#e8d48a]">{column.title}</p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#b7aea0]">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} prefetch className="inline-flex min-h-9 items-center transition hover:text-[#e8d48a] sm:min-h-0">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/5">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-4 text-xs leading-5 text-[#8a8276] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <p className="text-balance text-[#8a8276]">Online payment only · Exchange only · No cash / COD</p>
        </div>
      </div>
    </footer>
  );
}
