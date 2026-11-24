import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/site/account-form";
import { getAccount, safeReturnPath } from "@/lib/account";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: SearchProps) {
  const next = safeReturnPath(firstParam((await searchParams).next) || "/account");
  const account = await getAccount();
  if (account) redirect(next);

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-[#172044]">Create account</h1>
      <p className="mt-2 text-sm text-[#5d6b88]">Save ratings and orders under your own login.</p>
      <AccountForm mode="register" next={next} />
    </div>
  );
}
