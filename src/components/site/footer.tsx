import Link from "next/link";
import type { Setting } from "@prisma/client";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/gallery", label: "Shop puzzles" },
      { href: "/categories", label: "Categories" },
      { href: "/videos", label: "Solutions" },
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
    ],
  },
] as const;

const socials = [
  { key: "youtube", label: "YouTube" },
  { key: "instagram", label: "Instagram" },
  { key: "twitter", label: "X" },
  { key: "facebook", label: "Facebook" },
] as const;

export function Footer({ settings }: { settings: Setting }) {
  const links = socials.filter((item) => settings[item.key]);

  return (
    <footer className="mt-auto border-t border-[#e7e9f2] bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <img src="/brand/a3-iq-puzzles.webp" alt="" className="h-16 w-16 rounded-2xl object-cover" />
            <span className="font-display text-xl font-semibold text-[#172044]">{settings.siteName}</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-6 text-[#5d6b88]">{settings.tagline}</p>
          {links.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {links.map((item) => (
                <a key={item.key} href={settings[item.key]} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#e4e7f2] px-3 py-1.5 text-xs font-semibold text-[#172044] hover:border-[#5125D5] hover:text-[#5125D5]">
                  {item.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="text-sm font-semibold text-[#172044]">{column.title}</p>
            <ul className="mt-4 space-y-2 text-sm text-[#5d6b88]">
              {column.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-[#5125D5]">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#e7e9f2]">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#6b7694] sm:px-6">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <Link href="/admin" className="hover:text-[#5125D5]">Admin</Link>
        </div>
      </div>
    </footer>
  );
}
