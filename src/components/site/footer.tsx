import Link from "next/link";
import type { Setting } from "@prisma/client";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/puzzles", label: "Shop puzzles" },
      { href: "/categories", label: "Categories" },
      { href: "/solutions", label: "Solutions" },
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
    <footer className="mt-auto border-t border-[#e7dfd0] bg-[#fbf6ee] text-[#3a2e1e]">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <img src="/brand/a3-iq-puzzles.webp" alt="" className="h-16 w-16 rounded-2xl object-cover ring-1 ring-[#c6a15b]" />
            <span>
              <span className="block font-display text-xl font-semibold">{settings.siteName}</span>
              <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-[#9a7428]">{settings.tagline}</span>
            </span>
          </Link>
          {links.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {links.map((item) => (
                <a key={item.key} href={settings[item.key]} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#e4d3ae] px-3 py-1.5 text-xs font-semibold hover:border-[#c6a15b] hover:text-[#9a7428]">
                  {item.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="text-sm font-semibold text-[#9a7428]">{column.title}</p>
            <ul className="mt-4 space-y-2 text-sm text-[#6d5c45]">
              {column.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#e7dfd0]">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#6d5c45] sm:px-6">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <Link href="/admin">Admin</Link>
        </div>
      </div>
    </footer>
  );
}
