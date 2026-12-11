"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLockup } from "@/components/site/brand-lockup";
import { useShop } from "@/components/site/shop-provider";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Home", match: (path: string) => path === "/" },
  { href: "/puzzles", label: "Shop", match: (path: string) => path.startsWith("/puzzles") || path.startsWith("/shop") },
  { href: "/categories", label: "Categories", match: (path: string) => path.startsWith("/categories") },
  { href: "/solutions", label: "Solutions", match: (path: string) => path.startsWith("/solutions") || path.includes("/solution") },
  { href: "/blog", label: "Blog", match: (path: string) => path.startsWith("/blog") },
  { href: "/about", label: "About", match: (path: string) => path.startsWith("/about") },
  { href: "/contact", label: "Contact", match: (path: string) => path.startsWith("/contact") },
] as const;

export function Header({ siteName, accountName = "" }: { siteName: string; accountName?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loggedIn = Boolean(accountName) || shop.loggedIn;
  const accountLabel = accountName ? `Account, ${accountName}` : "Account";
  const isHome = pathname === "/";

  useEffect(() => {
    const hrefs = [...nav.map((item) => item.href), "/cart", "/account"];
    for (const href of hrefs) {
      router.prefetch(href, { kind: "full" as NonNullable<Parameters<typeof router.prefetch>[1]>["kind"] });
    }
  }, [router]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <header
      className={cn(
        "z-40 border-b transition-[background,box-shadow,border-color] duration-300",
        isHome && !scrolled ? "absolute inset-x-0 top-0" : "sticky top-0",
        isHome
          ? scrolled
            ? "border-[#d4af37]/20 bg-[#070707]/92 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
            : "border-transparent bg-transparent"
          : scrolled
            ? "border-neutral-200/90 bg-white/92 shadow-[0_10px_40px_-24px_rgba(0,0,0,0.35)] backdrop-blur-2xl"
            : "border-neutral-200/60 bg-white/80 backdrop-blur-xl",
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#c9a227]/35 to-transparent" />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 sm:grid-cols-[auto_1fr_auto] sm:gap-3 sm:px-6 sm:py-3.5 lg:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1.1fr)] lg:gap-6">
        <Link
          href="/"
          className="min-w-0 justify-self-start rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-[#c9a227]/40"
          aria-label={siteName}
        >
          <BrandLockup name={siteName} light={isHome} />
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
                  isHome
                    ? current
                      ? "text-[#e8d48a]"
                      : "text-[#cfc6b8] hover:bg-white/5 hover:text-[#f3eee4]"
                    : current
                      ? "font-semibold text-neutral-950"
                      : "text-neutral-500 hover:bg-neutral-100/80 hover:text-neutral-900",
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
          <div
            className={cn(
              "flex items-center gap-0.5 rounded-full p-0.5 sm:p-1",
              isHome
                ? "border border-white/15 bg-white/[0.04]"
                : "border border-neutral-200/90 bg-neutral-50/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]",
            )}
          >
            <button
              type="button"
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((value) => !value);
                setOpen(false);
              }}
              className={cn(
                "grid h-9 w-9 place-items-center rounded-full transition",
                isHome
                  ? cn("text-[#d7cfc2] hover:bg-white/10 hover:text-[#e8d48a]", searchOpen && "bg-white/10 text-[#e8d48a]")
                  : cn("text-neutral-700 hover:bg-white hover:text-black", searchOpen && "bg-white text-black shadow-sm"),
              )}
            >
              <SearchIcon />
            </button>
            <Link
              href="/cart"
              prefetch
              aria-label="Cart"
              className={cn(
                "relative grid h-9 w-9 place-items-center rounded-full transition",
                isHome ? "text-[#d7cfc2] hover:bg-white/10 hover:text-[#e8d48a]" : "text-neutral-700 hover:bg-white hover:text-black",
              )}
            >
              <BagIcon />
              {shop.cart.length ? (
                <span
                  className={cn(
                    "absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold shadow-sm",
                    isHome ? "bg-[#c9a227] text-[#14110e]" : "bg-neutral-950 text-white",
                  )}
                >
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
                  "grid h-9 w-9 place-items-center rounded-full transition",
                  isHome
                    ? cn("text-[#d7cfc2] hover:bg-white/10 hover:text-[#e8d48a]", pathname.startsWith("/account") && "bg-white/10 text-[#e8d48a]")
                    : cn("text-neutral-700 hover:bg-white hover:text-black", pathname.startsWith("/account") && "bg-white text-black shadow-sm"),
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
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-full transition",
                  isHome ? "text-[#d7cfc2] hover:bg-white/10 hover:text-[#e8d48a]" : "text-neutral-700 hover:bg-white hover:text-black",
                )}
              >
                <UserIcon />
              </button>
            )}
          </div>

          <button
            type="button"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition sm:h-10 sm:w-10 lg:hidden",
              isHome
                ? cn(
                    "border border-white/15 bg-white/[0.04] text-[#e8e2d6] hover:border-[#d4af37]/40 hover:text-[#e8d48a]",
                    open && "border-[#d4af37]/50 bg-[#c9a227]/10 text-[#e8d48a]",
                  )
                : cn(
                    "border border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 hover:bg-neutral-50",
                    open && "border-neutral-900 bg-neutral-950 text-white hover:bg-neutral-900 hover:text-white",
                  ),
            )}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => {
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
        <div className="border-t border-neutral-200/80 bg-white/95 px-3 py-3 sm:px-6 sm:py-4">
          <form action="/puzzles" className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row" onSubmit={() => setSearchOpen(false)}>
            <label className="relative block w-full min-w-0">
              <span className="sr-only">Search puzzles</span>
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400">
                <SearchIcon />
              </span>
              <input
                name="q"
                autoFocus
                placeholder="Search puzzles..."
                className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-3 pl-11 pr-4 text-sm text-black outline-none transition placeholder:text-neutral-400 focus:border-[#c9a227]/60 focus:bg-white focus:ring-4 focus:ring-[#c9a227]/10"
              />
            </label>
            <button
              type="submit"
              className="rounded-full bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 sm:shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      ) : null}

      {open ? (
        <div className="max-h-[min(70vh,32rem)] overflow-y-auto border-t border-neutral-200/80 bg-white/98 px-3 py-3 sm:px-4 sm:py-4 lg:hidden">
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
                      ? "bg-neutral-950 font-semibold text-white"
                      : "text-neutral-700 hover:bg-neutral-100 hover:text-black",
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
                  "mt-1 rounded-2xl px-3.5 py-3 text-sm text-neutral-700 hover:bg-neutral-100 hover:text-black",
                  pathname.startsWith("/account") && "bg-neutral-100 font-semibold text-black",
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
                className="mt-1 rounded-2xl px-3.5 py-3 text-left text-sm text-neutral-700 hover:bg-neutral-100 hover:text-black"
              >
                Log in / Sign up
              </button>
            )}
          </div>
        </div>
      ) : null}
    </header>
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
