"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "Overview", match: (path: string) => path === "/account" },
  { href: "/account/orders", label: "Orders", match: (path: string) => path.startsWith("/account/orders") },
  { href: "/account/profile", label: "Profile", match: (path: string) => path.startsWith("/account/profile") },
  { href: "/wishlist", label: "Wishlist", match: (path: string) => path.startsWith("/wishlist") },
  { href: "/cart", label: "Cart", match: (path: string) => path.startsWith("/cart") },
] as const;

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="-mx-1 overflow-x-auto border-b border-neutral-200 pb-4">
      <div className="flex min-w-max gap-2 px-1">
        {links.map((link) => {
          const current = link.match(pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition",
                current ? "bg-black text-[#fff]" : "border border-neutral-300 bg-white text-neutral-700 hover:border-black hover:text-black",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
