import Link from "next/link";
import { BrandLockup } from "@/components/site/brand-lockup";
import type { Setting } from "@prisma/client";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/puzzles", label: "Shop puzzles" },
      { href: "/categories", label: "Collections" },
      { href: "/solutions", label: "Solutions" },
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
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" },
      { href: "/shipping", label: "Shipping & Returns" },
    ],
  },
] as const;

export function Footer({ settings }: { settings: Setting }) {
  const blurb = [settings.tagline || "Challenge · Solve · Evolve", "Studio films, guides, and premium puzzles."].filter(Boolean).join(". ");
  const socials = [
    settings.instagram ? { label: "Instagram", href: settings.instagram } : null,
    settings.facebook ? { label: "Facebook", href: settings.facebook } : null,
    settings.discord?.includes("wa.me") ? { label: "WhatsApp", href: settings.discord } : null,
    settings.youtube ? { label: "YouTube", href: settings.youtube } : null,
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <footer className="mt-auto border-t border-[#d4af37]/15 bg-[#050505] text-[#f3eee4]">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label={settings.siteName}>
            <BrandLockup name={settings.siteName} large light />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#9a9080]">{blurb}</p>
          {settings.contactEmail || settings.contactPhone ? (
            <p className="mt-3 max-w-sm text-sm leading-6 text-[#9a9080]">
              {settings.contactEmail ? (
                <a className="transition hover:text-[#e8d48a]" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a>
              ) : null}
              {settings.contactEmail && settings.contactPhone ? " · " : null}
              {settings.contactPhone ? (
                <a className="transition hover:text-[#e8d48a]" href={`tel:${settings.contactPhone.replace(/\D/g, "")}`}>
                  {settings.contactPhone}
                </a>
              ) : null}
            </p>
          ) : null}
          {socials.length ? (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#b7aea0]">
              {socials.map((item) => (
                <li key={item.label}>
                  <a href={item.href} target="_blank" rel="noreferrer" className="transition hover:text-[#e8d48a]">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-6 sm:contents">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#e8d48a]">{column.title}</p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#b7aea0]">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} prefetch className="transition hover:text-[#e8d48a]">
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
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-4 text-xs leading-5 text-[#7d766a] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <p className="text-[#6f675c]">Online payment only · Exchange only · No cash / COD</p>
        </div>
      </div>
    </footer>
  );
}
