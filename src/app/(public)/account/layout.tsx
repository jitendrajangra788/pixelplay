import type { Metadata } from "next";
import { AccountNav } from "@/components/site/account-nav";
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
          <div className="relative overflow-hidden rounded-3xl border border-[#d4af37]/25 bg-[radial-gradient(circle_at_85%_0%,rgba(212,175,55,0.22),transparent_55%),linear-gradient(180deg,#15120c,#0d0b08)] p-5 sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#d4af37]/10 blur-3xl" />
            <div className="relative flex items-center gap-4 sm:gap-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] font-[family-name:var(--font-syne)] text-lg font-bold text-[#1a1408] shadow-[0_8px_24px_rgba(212,175,55,0.25)] ring-2 ring-[#d4af37]/40 ring-offset-2 ring-offset-[#120f0a] sm:h-16 sm:w-16 sm:text-xl">
                {initials(account.name, account.email)}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#d4af37]">My account</p>
                <h1 className="mt-1 truncate font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f5f3eb] sm:text-3xl">
                  Hello, {account.name.split(" ")[0] || "there"}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#a89f90] sm:text-sm">
                  <span className="break-all">{account.email}</span>
                  <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-[#5a5245] sm:inline-block" />
                  <span>
                    Member since {account.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                  </span>
                </p>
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
