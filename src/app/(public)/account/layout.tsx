import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CalendarDays, Mail, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { AccountNav } from "@/components/site/account-nav";
import { LogoutButton } from "@/components/site/logout-button";
import { PageShell } from "@/components/site/chrome";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { robots: { index: false, follow: false } };

function initials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length) return parts.slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
  return email.slice(0, 1).toUpperCase();
}

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();

  return (
    <PageShell className={account ? "" : "narrow"}>
      {account ? (
        <header className="mb-6 sm:mb-8">
          <div className="relative overflow-hidden rounded-[28px] border border-[#d4af37]/25 bg-[#0d0b08] shadow-[0_30px_80px_-40px_rgba(212,175,55,0.35)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,rgba(212,175,55,0.28),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(212,175,55,0.08),transparent_50%)]" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(212,175,55,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.6)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(110deg,transparent_35%,black)]"
            />
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e4c65a]/70 to-transparent" />

            <LogoutButton compact className="absolute right-3 top-3 z-10 sm:hidden" />
            <div className="relative flex flex-col gap-5 p-5 sm:gap-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-8">
              <div className="flex items-center gap-4 sm:gap-5">
                <span className="relative shrink-0">
                  <span aria-hidden="true" className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#d4af37]/60 via-transparent to-[#f0d56a]/40 blur-[2px]" />
                  <span className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-b from-[#f4dc7a] to-[#a8821f] font-[family-name:var(--font-syne)] text-xl font-bold text-[#1a1408] ring-4 ring-[#0d0b08] sm:h-20 sm:w-20 sm:text-2xl">
                    {initials(account.name, account.email)}
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-[#0d0b08] text-[#e8d48a] ring-1 ring-[#d4af37]/50">
                    <BadgeCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8d48a]">
                    <Sparkles className="h-3 w-3" strokeWidth={2} aria-hidden="true" /> A3 Member
                  </p>
                  <h1 className="mt-2 truncate font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f5f3eb] sm:text-[2rem]">
                    Hello, <span className="bg-gradient-to-r from-[#f4dc7a] to-[#c9a227] bg-clip-text text-transparent">{account.name.split(" ")[0] || "there"}</span>
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#a89f90] sm:text-sm">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#8a7a55]" strokeWidth={1.8} aria-hidden="true" />
                      <span className="break-all">{account.email}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#8a7a55]" strokeWidth={1.8} aria-hidden="true" />
                      Member since {account.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                <Link
                  href="/puzzles"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8962e] px-5 py-2.5 text-sm font-semibold text-[#1a1408] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.7)] transition hover:brightness-110"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> Shop puzzles
                </Link>
                <Link
                  href="/account/orders"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#d4af37]/35 bg-white/[0.03] px-5 py-2.5 text-sm font-semibold text-[#e8d48a] backdrop-blur transition hover:border-[#d4af37]/70 hover:bg-[#d4af37]/10"
                >
                  <Truck className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> Track orders
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-4 sm:mt-5">
            <AccountNav />
          </div>
        </header>
      ) : null}
      {children}
    </PageShell>
  );
}
