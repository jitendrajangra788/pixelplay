import Link from "next/link";
import { BrandLockup } from "@/components/site/brand-lockup";
import { SocialIconRow, socialLinksFromSettings } from "@/components/site/social-icons";
import type { Setting } from "@prisma/client";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/puzzles", label: "Shop puzzles" },
      { href: "/categories", label: "Collections" },
      { href: "/solutions", label: "Solutions" },
      { href: "/blog", label: "Blog" },
      { href: "/cart", label: "Cart" },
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

const trust = [
  { label: "Online pay only", detail: "UPI · Card · Netbanking" },
  { label: "Exchange only", detail: "No returns / refunds" },
  { label: "Jaipur studio", detail: "Ships across India" },
] as const;

export function Footer({ settings }: { settings: Setting }) {
  const tagline = settings.tagline || "Challenge · Solve · Evolve";
  const socials = socialLinksFromSettings(settings);
  const phoneDigits = settings.contactPhone?.replace(/\D/g, "") || "";

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-[#d4af37]/20 bg-[#050505] text-[#f3eee4]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c9a227]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.12)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.08)_0%,transparent_70%)]"
      />

      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-[1.45fr_0.9fr_0.9fr]">
        <div>
          <Link href="/" aria-label={settings.siteName} className="inline-flex">
            <BrandLockup name={settings.siteName} large light />
          </Link>
          <p className="mt-5 max-w-sm text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e8d48a]">{tagline}</p>
          <p className="mt-3 max-w-sm text-sm leading-7 text-[#9a9080]">
            Premium wooden IQ puzzles from the Jaipur studio — mechanical, logical, and educational pieces with clear solution
            guides.
          </p>

          <ul className="mt-6 space-y-2.5">
            {settings.contactEmail ? (
              <li>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="group inline-flex max-w-full items-center gap-3 rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3 py-2.5 text-sm text-[#d7cfc2] transition hover:border-[#c9a227]/40 hover:text-[#e8d48a]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d4af37]/25 bg-[#0e0c0a] text-[#e8d48a]">
                    <MailIcon />
                  </span>
                  <span className="min-w-0 truncate">{settings.contactEmail}</span>
                </a>
              </li>
            ) : null}
            {settings.contactPhone ? (
              <li>
                <a
                  href={`tel:${phoneDigits || settings.contactPhone}`}
                  className="group inline-flex max-w-full items-center gap-3 rounded-xl border border-[#d4af37]/15 bg-[#12100c]/80 px-3 py-2.5 text-sm text-[#d7cfc2] transition hover:border-[#c9a227]/40 hover:text-[#e8d48a]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d4af37]/25 bg-[#0e0c0a] text-[#e8d48a]">
                    <PhoneIcon />
                  </span>
                  <span>{settings.contactPhone}</span>
                </a>
              </li>
            ) : null}
            {settings.contactAddress ? (
              <li className="flex max-w-sm items-start gap-3 rounded-xl border border-[#d4af37]/10 bg-[#0e0c0a]/50 px-3 py-2.5 text-xs leading-5 text-[#8a8276]">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d4af37]/20 bg-[#12100c] text-[#c9a227]">
                  <PinIcon />
                </span>
                <span>{settings.contactAddress}</span>
              </li>
            ) : null}
          </ul>

          <div className="mt-6">
            <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7d766a]">Follow</p>
            <SocialIconRow items={socials} />
          </div>

          <Link
            href="/puzzles"
            className="mt-7 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#1a1408] shadow-[0_14px_30px_-16px_rgba(201,162,39,0.9)] transition hover:brightness-110"
          >
            Shop puzzles →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:contents">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e8d48a]">{column.title}</p>
              <span aria-hidden="true" className="mt-3 block h-px w-8 bg-gradient-to-r from-[#c9a227] to-transparent" />
              <ul className="mt-5 space-y-3 text-sm text-[#b7aea0]">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch
                      className="inline-flex items-center gap-2 transition hover:text-[#e8d48a]"
                    >
                      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#c9a227]/55" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="relative border-t border-[#d4af37]/12 bg-[#0a0908]/80">
        <div className="mx-auto grid w-full max-w-6xl gap-3 px-4 py-5 sm:grid-cols-3 sm:gap-4 sm:px-6">
          {trust.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#d4af37]/15 bg-[#12100c]/70 px-4 py-3 text-center sm:text-left"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e8d48a]">{item.label}</p>
              <p className="mt-1 text-xs text-[#8a8276]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative border-t border-white/5">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-4 text-xs leading-5 text-[#7d766a] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <p className="text-[#6f675c]">Crafted in Jaipur · Premium wooden IQ puzzles</p>
        </div>
      </div>
    </footer>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M8.2 4.8c.4-.4 1-.5 1.5-.3l2 1c.5.2.8.7.8 1.2v1.7c0 .4-.2.8-.5 1-.8.6-1.2 1.5-1 2.4.4 1.8 1.8 3.2 3.6 3.6.9.2 1.8-.2 2.4-1 .2-.3.6-.5 1-.5h1.7c.5 0 1 .3 1.2.8l1 2c.2.5.1 1.1-.3 1.5-1.2 1.2-3 1.7-4.7 1.2-3.8-1.1-6.9-4.2-8-8-.5-1.7 0-3.5 1.2-4.7Z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="12" cy="11" r="2.2" />
    </svg>
  );
}
