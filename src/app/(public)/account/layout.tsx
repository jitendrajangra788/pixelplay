import type { Metadata } from "next";
import { AccountNav } from "@/components/site/account-nav";
import { PageShell } from "@/components/site/chrome";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();

  return (
    <PageShell className={account ? "" : "narrow"}>
      {account ? (
        <header className="page-header mb-6 sm:mb-8">
          <p className="page-eyebrow">My account</p>
          <h1 className="page-title mt-2.5 sm:mt-3">Hello, {account.name || "there"}</h1>
          <p className="page-lead mt-3 sm:mt-3.5 break-all">{account.email}</p>
          <div className="mt-5 sm:mt-6">
            <AccountNav />
          </div>
        </header>
      ) : null}
      {children}
    </PageShell>
  );
}