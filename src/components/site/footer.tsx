import Link from "next/link";
import { BrandLockup } from "@/components/site/brand-lockup";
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
      { href: "/shipping", label: "Shipping & Returns" },
    ],
  },
] as const;

export function Footer({ settings }: { settings: Setting }) {
  const blurb = [settings.tagline, "Free shipping on orders over ₹4,200."].filter(Boolean).join(". ");

  return (
    <footer className="mt-auto border-t border-neutral-200 bg-[#fafafa] text-black">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label={settings.siteName}>
            <BrandLockup name={settings.siteName} large />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-neutral-500">{blurb}</p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:contents">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-semibold text-black">{column.title}</p>
              <ul className="mt-4 space-y-2.5 text-sm text-neutral-500">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} prefetch className="transition hover:text-black">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-neutral-200/80">
        <div className="mx-auto flex w-full max-w-6xl px-4 py-4 text-xs leading-5 text-neutral-400 sm:px-6">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
