import { AccountNav } from "@/components/site/account-nav";
import { getAccount } from "@/lib/account";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      {account ? (
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">My account</p>
          <h1 className="mt-1 text-[1.7rem] font-semibold tracking-tight text-black sm:text-4xl">Hello, {account.name || "there"}</h1>
          <p className="mt-1 text-sm text-neutral-500">{account.email}</p>
          <div className="mt-4">
            <AccountNav />
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}
