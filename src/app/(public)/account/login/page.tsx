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
    <div className="mx-auto w-full max-w-md px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-[#172044]">Log in</h1>
      <p className="mt-2 text-sm text-[#5d6b88]">Use your customer account to rate puzzles and place orders.</p>
      <AccountForm mode="login" next={next} />
    </div>
  );
}
