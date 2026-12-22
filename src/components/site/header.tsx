"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLockup } from "@/components/site/brand-lockup";
import { useShop } from "@/components/site/shop-provider";
import { useDismissible } from "@/lib/use-dismissible";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Home", match: (path: string) => path === "/" },
  { href: "/puzzles", label: "Shop", match: (path: string) => path.startsWith("/puzzles") || path.startsWith("/shop") || path.startsWith("/categories") },
  { href: "/solutions", label: "Solutions", match: (path: string) => path.startsWith("/solutions") || path.includes("/solution") },
  { href: "/blog", label: "Blog", match: (path: string) => path.startsWith("/blog") },
  { href: "/about", label: "About", match: (path: string) => path.startsWith("/about") },
  { href: "/contact", label: "Contact", match: (path: string) => path.startsWith("/contact") },
] as const;

export function Header({ siteName, accountName = "" }: { siteName: string; accountName?: string }) {
  const pathname = usePathname();
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const loggedIn = Boolean(accountName) || shop.loggedIn;
  const accountLabel = accountName ? `Account, ${accountName}` : "Account";
  const isHome = pathname === "/";
  const closeMenus = useCallback(() => {
    setOpen(false);
    setSearchOpen(false);
  }, []);

  useDismissible(open || searchOpen, closeMenus, headerRef);

  useEffect(() => {
    const onScroll = () => {
      // Scroll lock pins the body with a negative top, so scrollY reads 0 while the menu is open.
      if (document.documentElement.classList.contains("scroll-locked")) return;
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
    setSearchOpen(false);
  }

  useScrollLock(open);

  const overlaysHero = isHome && !scrolled;

  return (
    <>
    {open && !overlaysHero ? <div aria-hidden="true" style={{ height: barHeight }} className="print:hidden" /> : null}
    <header
      ref={headerRef}
      className={cn(
        "z-40 border-b transition-[background,box-shadow,border-color] duration-300 print:hidden",
        open ? "fixed inset-x-0 top-0" : overlaysHero ? "absolute inset-x-0 top-0" : "sticky top-0",
        isHome && !scrolled
          ? "border-transparent bg-transparent"
          : "border-[#d4af37]/20 bg-[#070707]/92 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.85)] backdrop-blur-2xl",
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#c9a227]/35 to-transparent" />

      <div ref={barRef} className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 sm:grid-cols-[auto_1fr_auto] sm:gap-3 sm:px-6 sm:py-3.5 lg:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1.1fr)] lg:gap-6">
        <Link
          href="/"
          className="min-w-0 justify-self-start rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-[#c9a227]/40"
          aria-label={siteName}
        >
          <BrandLockup name={siteName} light />
        </Link>

        <nav className="hidden items-center justify-center gap-1 xl:gap-1.5 lg:flex" aria-label="Primary">
          {nav.map((item) => {
            const current = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3 py-2 text-[12px] font-medium uppercase leading-normal tracking-[0.16em] transition duration-200 xl:px-3.5",
                  current ? "text-[#e8d48a]" : "text-[#cfc6b8] hover:bg-white/5 hover:text-[#f3eee4]",
                )}
              >
                {item.label}
                {current ? (
                  <span className="absolute inset-x-3 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#b8962e] via-[#d4af37] to-[#b8962e]" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="col-start-2 flex items-center justify-self-end gap-1 sm:col-start-3 sm:gap-1.5 lg:col-start-auto">
          <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.04] p-0.5 sm:p-1">
            <button
              type="button"
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((value) => !value);
                setOpen(false);
              }}
              className={cn(
                "grid h-9 w-9 place-items-center rounded-full text-[#d7cfc2] transition hover:bg-white/10 hover:text-[#e8d48a]",
                searchOpen && "bg-white/10 text-[#e8d48a]",
              )}
            >
              <SearchIcon />
            </button>
            <Link
              href="/cart"
              prefetch
              aria-label="Cart"
              className="relative grid h-9 w-9 place-items-center rounded-full text-[#d7cfc2] transition hover:bg-white/10 hover:text-[#e8d48a]"
            >
              <BagIcon />
              {shop.ready && shop.cart.length ? (
                <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#c9a227] px-1 text-[10px] font-semibold text-[#14110e] shadow-sm">
                  {shop.cart.length}
                </span>
              ) : null}
            </Link>
            {loggedIn ? (
              <Link
                href="/account"
                prefetch
                aria-label={accountLabel}
                title={accountLabel}
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-full text-[#d7cfc2] transition hover:bg-white/10 hover:text-[#e8d48a]",
                  pathname.startsWith("/account") && "bg-white/10 text-[#e8d48a]",
                )}
              >
                <UserIcon />
              </Link>
            ) : (
              <button
                type="button"
                aria-label="Log in"
                title="Log in"
                onClick={() => shop.openAuth("login")}
                className="grid h-9 w-9 place-items-center rounded-full text-[#d7cfc2] transition hover:bg-white/10 hover:text-[#e8d48a]"
              >
                <UserIcon />
              </button>
            )}
          </div>

          <button
            type="button"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-[#e8e2d6] transition hover:border-[#d4af37]/40 hover:text-[#e8d48a] sm:h-10 sm:w-10 lg:hidden",
              open && "border-[#d4af37]/50 bg-[#c9a227]/10 text-[#e8d48a]",
            )}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => {
              setBarHeight(
                searchOpen
                  ? (barRef.current?.getBoundingClientRect().height ?? 0) + 1
                  : (headerRef.current?.getBoundingClientRect().height ?? 0),
              );
              setOpen((value) => !value);
              setSearchOpen(false);
            }}
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              {open ? <path d="M5 5l10 10M15 5 5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-[#d4af37]/15 bg-[#070707]/96 px-3 py-3 sm:px-6 sm:py-4">
          <form action="/puzzles" className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row" onSubmit={() => setSearchOpen(false)}>
            <label className="relative block w-full min-w-0">
              <span className="sr-only">Search puzzles</span>
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8a8276]">
                <SearchIcon />
              </span>
              <input
                name="q"
                autoFocus
                placeholder="Search puzzles..."
                className="w-full rounded-full border border-[#d4af37]/25 bg-[#12100c] py-3 pl-11 pr-4 text-sm text-[#f3eee4] outline-none transition placeholder:text-[#8a8276] focus:border-[#c9a227]/60 focus:ring-4 focus:ring-[#c9a227]/10"
              />
            </label>
            <button
              type="submit"
              className="rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-3 text-sm font-semibold text-[#1a1408] transition hover:brightness-110 sm:shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      ) : null}

      {open ? (
        <div className="max-h-[min(70vh,32rem)] overflow-y-auto border-t border-[#d4af37]/15 bg-[#070707]/98 px-3 py-3 sm:px-4 sm:py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {nav.map((item) => {
              const current = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => {
                    setOpen(false);
                    setSearchOpen(false);
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm transition",
                    current
                      ? "bg-[#c9a227]/15 font-semibold text-[#e8d48a]"
                      : "text-[#d7cfc2] hover:bg-white/5 hover:text-[#e8d48a]",
                  )}
                >
                  {item.label}
                  {current ? <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]" /> : null}
                </Link>
              );
            })}
            {loggedIn ? (
              <Link
                href="/account"
                prefetch
                onClick={() => {
                  setOpen(false);
                  setSearchOpen(false);
                }}
                className={cn(
                  "mt-1 rounded-2xl px-3.5 py-3 text-sm text-[#d7cfc2] hover:bg-white/5 hover:text-[#e8d48a]",
                  pathname.startsWith("/account") && "bg-white/5 font-semibold text-[#e8d48a]",
                )}
              >
                {accountName || "Account"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  shop.openAuth("login");
                }}
                className="mt-1 rounded-2xl px-3.5 py-3 text-left text-sm text-[#d7cfc2] hover:bg-white/5 hover:text-[#e8d48a]"
              >
                Log in / Sign up
              </button>
            )}
          </div>
        </div>
      ) : null}
    </header>
    </>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13.5 13.5 17 17" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19c1.4-3.1 3.7-4.6 6.5-4.6S17.1 15.9 18.5 19" />
    </svg>
  );
}
