import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/site/account-form";
import { getAccount, safeReturnPath } from "@/lib/account";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: SearchProps) {
  const next = safeReturnPath(firstParam((await searchParams).next) || "/account");
  const account = await getAccount();
  if (account) redirect(next);

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">Log in</h1>
      <p className="mt-2 text-sm text-neutral-500">Track orders, manage profile, and checkout faster.</p>
      <p className="mt-3 rounded-xl bg-neutral-50 px-4 py-3 text-xs text-neutral-600">
        Demo: <span className="font-medium text-black">demo@a3iq.gg</span> / <span className="font-medium text-black">Demo@12345</span>
      </p>
      <AccountForm mode="login" next={next} />
    </div>
  );
}
