"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/site/logout-button";
import { cn } from "@/lib/utils";

const icons = {
  overview: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  orders: "M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9",
  addresses: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5a7.5 7.5 0 0 1 15 0",
  wishlist: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z",
  cart: "M3.5 4.5h2.2l2 10.5h10.6l1.9-7.5H7M9.5 19.5h.01M17 19.5h.01",
} as const;

const links = [
  { href: "/account", label: "Overview", icon: icons.overview, match: (path: string) => path === "/account" },
  { href: "/account/orders", label: "Orders", icon: icons.orders, match: (path: string) => path.startsWith("/account/orders") },
  { href: "/account/addresses", label: "Addresses", icon: icons.addresses, match: (path: string) => path.startsWith("/account/addresses") },
  { href: "/account/profile", label: "Profile", icon: icons.profile, match: (path: string) => path.startsWith("/account/profile") },
  { href: "/wishlist", label: "Wishlist", icon: icons.wishlist, match: (path: string) => path.startsWith("/wishlist") },
  { href: "/cart", label: "Cart", icon: icons.cart, match: (path: string) => path.startsWith("/cart") },
] as const;

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="flex flex-col gap-3 border-b border-[#d4af37]/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {links.map((link) => {
          const current = link.match(pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60",
                current
                  ? "border-transparent bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408] shadow-[0_6px_18px_rgba(212,175,55,0.22)]"
                  : "border-[#d4af37]/25 bg-[#12100c] text-[#d7cfc2] hover:border-[#d4af37]/55 hover:text-[#e8d48a]",
              )}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={link.icon} />
              </svg>
              {link.label}
            </Link>
          );
        })}
      </div>
      <LogoutButton />
    </nav>
  );
}
