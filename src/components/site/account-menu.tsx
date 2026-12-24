"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { Heart, KeyRound, LogOut, MapPin, Package, UserRound, type LucideIcon } from "lucide-react";
import { useDismissible } from "@/lib/use-dismissible";
import { cn } from "@/lib/utils";

const items: Array<{ href: string; label: string; hint: string; icon: LucideIcon }> = [
  { href: "/account", label: "My account", hint: "Overview & details", icon: UserRound },
  { href: "/account/orders", label: "My orders", hint: "Track, invoices, reorder", icon: Package },
  { href: "/account/addresses", label: "Saved addresses", hint: "Delivery addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", hint: "Puzzles you saved", icon: Heart },
  { href: "/account/profile#password", label: "Change password", hint: "Keep your account safe", icon: KeyRound },
];

export function AccountMenu({ name, email, onOpen }: { name: string; email: string; onOpen?: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissible(open, close, rootRef);

  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  const displayName = name || "My account";
  const initial = (name || email || "A").trim().charAt(0).toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={name ? `Account, ${name}` : "Account"}
        title={name ? `Account, ${name}` : "Account"}
        onClick={() => {
          setOpen((value) => !value);
          onOpen?.();
        }}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-full text-[#d7cfc2] transition hover:bg-white/10 hover:text-[#e8d48a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227]/50",
          (open || pathname.startsWith("/account")) && "bg-white/10 text-[#e8d48a]",
        )}
      >
        {name ? (
          <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[12px] font-bold text-[#1a1408]">
            {initial}
          </span>
        ) : (
          <UserRound className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-[min(18rem,calc(100vw-1.5rem))] origin-top-right overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-[#100e0b]/98 text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 border-b border-white/[0.07] bg-gradient-to-br from-[#c9a227]/[0.12] to-transparent px-4 py-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-sm font-bold text-[#1a1408]">
              {initial}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[#f3eee4]">Hi, {displayName}</span>
              {email ? <span className="block truncate text-xs text-[#9a9080]">{email}</span> : null}
            </span>
          </div>

          <div className="p-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const current = item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href.split("#")[0]) && !item.href.includes("#");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={close}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-2.5 py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227]/50",
                    current ? "bg-[#c9a227]/12 text-[#e8d48a]" : "text-[#d7cfc2] hover:bg-white/[0.06] hover:text-[#f3eee4]",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition",
                      current ? "bg-[#c9a227]/20 text-[#e8d48a]" : "bg-white/[0.05] text-[#b5ab9b] group-hover:text-[#e8d48a]",
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium leading-5">{item.label}</span>
                    <span className="block truncate text-[11px] leading-4 text-[#8a8276]">{item.hint}</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <form action="/api/account/logout" method="post" onSubmit={() => setLoggingOut(true)} className="border-t border-white/[0.07] p-1.5">
            <button
              type="submit"
              role="menuitem"
              disabled={loggingOut}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-wait disabled:opacity-70"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-500/10">
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
