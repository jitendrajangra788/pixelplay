"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useShop } from "@/components/site/shop-provider";
import { cn } from "@/lib/utils";

type NavCategory = { name: string; slug: string };
type Social = { href: string; label: string };

export function Header({
  siteName,
  categories,
  socials,
  accountName,
}: {
  siteName: string;
  categories: NavCategory[];
  socials: Social[];
  accountName: string;
}) {
  const accountHref = accountName ? "/account" : "/account/login";
  const accountLabel = accountName || "Log in";
  const pathname = usePathname();
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const shopLinks = [
    { href: "/puzzles", label: "All puzzles" },
    { href: "/gallery", label: "Photo gallery" },
    ...categories.map((item) => ({ href: `/categories/${item.slug}`, label: item.name })),
  ];
  const categoryLinks = categories.map((item) => ({ href: `/categories/${item.slug}`, label: item.name }));

  return (
    <div className="border-b border-[#e7e9f2] bg-white">
      <div className="on-navy bg-[#172044] text-white">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
          <p className="truncate">Free shipping on orders over $50</p>
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/blog" className="hover:text-[#d9ccff]">Blog</Link>
            <Link href="/about" className="hover:text-[#d9ccff]">About</Link>
            <Link href="/contact" className="hover:text-[#d9ccff]">Contact</Link>
            {socials.map((item) => (
              <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label} className="hidden text-[11px] font-semibold tracking-wide hover:text-[#d9ccff] sm:inline">
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#5125D5] text-white">
              <PuzzleMark />
            </span>
            <span className="font-display text-lg font-semibold text-[#172044]">{siteName}</span>
          </Link>
          <nav className="ml-4 hidden items-center gap-5 lg:flex" aria-label="Primary">
            <NavLink href="/" current={pathname === "/"}>Home</NavLink>
            <Drop label="Shop Puzzles" href="/puzzles" items={shopLinks} />
            <NavLink href="/solutions" current={pathname.startsWith("/solutions") || pathname.includes("/solution")}>Solutions</NavLink>
            <Drop label="Categories" href="/categories" items={categoryLinks} />
            <NavLink href="/how-to-play" current={pathname.startsWith("/how-to-play")}>How to Play</NavLink>
            <NavLink href="/faq" current={false}>FAQ</NavLink>
          </nav>
          <form action="/puzzles" className="ml-auto hidden min-w-0 flex-1 items-center lg:flex">
            <label className="relative ml-auto block w-full max-w-xs">
              <span className="sr-only">Search puzzles</span>
              <input name="q" placeholder="Search puzzles..." className="w-full rounded-full border border-[#e4e7f2] bg-[#f7f8fc] py-2 pl-4 pr-10 text-sm text-[#172044] outline-none focus:border-[#5125D5]" />
              <button type="submit" aria-label="Search" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667190]">
                <SearchIcon />
              </button>
            </label>
          </form>
          <div className="ml-auto flex items-center gap-1 lg:ml-3">
            <Link href={accountHref} aria-label={accountLabel} className="inline-flex h-10 items-center gap-1 rounded-full px-2 text-sm font-semibold text-[#172044] hover:bg-[#f4f1ff]">
              <UserIcon />
              <span className="hidden max-w-28 truncate sm:inline">{accountLabel}</span>
            </Link>
            <IconLink href="/wishlist" label="Wishlist" count={shop.wishlist.length}><HeartIcon /></IconLink>
            <IconLink href="/cart" label="Cart" count={shop.cart.length}><BagIcon /></IconLink>
            <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-[#172044] lg:hidden" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((value) => !value)}>
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                {open ? <path d="M5 5l10 10M15 5 5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
              </svg>
            </button>
          </div>
        </div>
        {open ? (
          <div className="border-t border-[#e7e9f2] px-4 py-4 lg:hidden">
            <form action="/puzzles" className="mb-3">
              <input name="q" placeholder="Search puzzles..." className="w-full rounded-full border border-[#e4e7f2] px-4 py-2.5 text-sm outline-none focus:border-[#5125D5]" />
            </form>
            <div className="flex flex-col gap-1 text-sm">
              <MobileLink href={accountHref} onClick={() => setOpen(false)}>{accountLabel}</MobileLink>
              <MobileLink href="/" onClick={() => setOpen(false)}>Home</MobileLink>
              <MobileLink href="/puzzles" onClick={() => setOpen(false)}>All puzzles</MobileLink>
              {categories.map((item) => (
                <MobileLink key={item.slug} href={`/categories/${item.slug}`} onClick={() => setOpen(false)}>{item.name}</MobileLink>
              ))}
              <MobileLink href="/solutions" onClick={() => setOpen(false)}>Solutions</MobileLink>
              <MobileLink href="/how-to-play" onClick={() => setOpen(false)}>How to Play</MobileLink>
              <MobileLink href="/faq" onClick={() => setOpen(false)}>FAQ</MobileLink>
            </div>
          </div>
        ) : null}
      </header>
    </div>
  );
}

function NavLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={cn("text-sm font-medium", current ? "text-[#5125D5]" : "text-[#24304f] hover:text-[#5125D5]")}>
      {children}
    </Link>
  );
}

function Drop({ label, href, items }: { label: string; href: string; items: { href: string; label: string }[] }) {
  return (
    <div className="group relative">
      <Link href={href} className="text-sm font-medium text-[#24304f] hover:text-[#5125D5]">{label}</Link>
      {items.length ? (
        <div className="invisible absolute left-0 top-full z-50 w-56 pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
          <div className="rounded-2xl border border-[#e7e9f2] bg-white p-2 shadow-[0_12px_30px_rgba(23,32,68,0.08)]">
            {items.map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-xl px-3 py-2 text-sm text-[#24304f] hover:bg-[#f4f1ff] hover:text-[#5125D5]">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MobileLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick: () => void }) {
  return <Link href={href} onClick={onClick} className="rounded-xl px-3 py-2.5 text-[#172044] hover:bg-[#f4f1ff]">{children}</Link>;
}

function IconLink({ href, label, count, children }: { href: string; label: string; count?: number; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={count ? `${label}, ${count}` : label} className="relative grid h-10 w-10 place-items-center rounded-full text-[#172044] hover:bg-[#f4f1ff]">
      {children}
      {count ? <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#5125D5] px-1 text-[10px] font-semibold text-white">{count}</span> : null}
    </Link>
  );
}

function PuzzleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M8 3h3a2 2 0 0 1 2 2 2 2 0 0 0 2 2h2v3a2 2 0 0 1-2 2 2 2 0 0 0 0 4 2 2 0 0 1 2 2v3h-3a2 2 0 0 1-2-2 2 2 0 0 0-4 0 2 2 0 0 1-2 2H4v-3a2 2 0 0 1 2-2 2 2 0 0 0 0-4 2 2 0 0 1-2-2V7h2a2 2 0 0 0 2-2V3Z" />
    </svg>
  );
}
function SearchIcon() {
  return <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="9" r="5.5" /><path d="M13.5 13.5 17 17" /></svg>;
}
function UserIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3" /><path d="M5 19c1.5-3 3.8-4.5 7-4.5S17.5 16 19 19" /></svg>;
}
function HeartIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9Z" /></svg>;
}
function BagIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V7a3 3 0 0 1 6 0v1" /></svg>;
}
