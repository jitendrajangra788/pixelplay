"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/site/logout-button";
import { storeChipActiveClass, storeChipClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "Overview", match: (path: string) => path === "/account" },
  { href: "/account/orders", label: "Orders", match: (path: string) => path.startsWith("/account/orders") },
  { href: "/account/addresses", label: "Addresses", match: (path: string) => path.startsWith("/account/addresses") },
  { href: "/account/profile", label: "Profile", match: (path: string) => path.startsWith("/account/profile") },
  { href: "/wishlist", label: "Wishlist", match: (path: string) => path.startsWith("/wishlist") },
  { href: "/cart", label: "Cart", match: (path: string) => path.startsWith("/cart") },
] as const;

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="flex flex-col gap-3 border-b border-[#d4af37]/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-0.5">
        {links.map((link) => {
          const current = link.match(pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition", current ? storeChipActiveClass : storeChipClass)}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
      <LogoutButton />
    </nav>
  );
}