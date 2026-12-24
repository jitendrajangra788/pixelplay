"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, MapPin, Package, ShoppingCart, UserRound, type LucideIcon } from "lucide-react";
import { LogoutButton } from "@/components/site/logout-button";
import { cn } from "@/lib/utils";

const links: ReadonlyArray<{ href: string; label: string; icon: LucideIcon; match: (path: string) => boolean }> = [
  { href: "/account", label: "Overview", icon: House, match: (path) => path === "/account" },
  { href: "/account/orders", label: "Orders", icon: Package, match: (path) => path.startsWith("/account/orders") },
  { href: "/account/addresses", label: "Addresses", icon: MapPin, match: (path) => path.startsWith("/account/addresses") },
  { href: "/account/profile", label: "Profile", icon: UserRound, match: (path) => path.startsWith("/account/profile") },
  { href: "/wishlist", label: "Wishlist", icon: Heart, match: (path) => path.startsWith("/wishlist") },
  { href: "/cart", label: "Cart", icon: ShoppingCart, match: (path) => path.startsWith("/cart") },
];

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 sm:overflow-x-auto sm:[scrollbar-width:none] sm:[&::-webkit-scrollbar]:hidden">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#d4af37]/20 bg-[#100e0b]/90 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:inline-flex sm:gap-1 sm:rounded-full sm:p-1">
          {links.map((link) => {
            const current = link.match(pathname);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2.5 text-[12px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60 sm:h-9 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:py-0 sm:text-[13px]",
                  current
                    ? "bg-gradient-to-b from-[#f0d56a] to-[#b8962e] font-semibold text-[#1a1408] shadow-[0_6px_18px_-6px_rgba(212,175,55,0.6)]"
                    : "text-[#b5ab9b] hover:bg-white/[0.05] hover:text-[#f0d56a]",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0 sm:h-4 sm:w-4" strokeWidth={current ? 2.1 : 1.8} aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="hidden sm:block">
        <LogoutButton />
      </div>
    </nav>
  );
}
