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
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl">Create account</h1>
      <p className="mt-2 text-sm text-neutral-500">Save your details for order tracking and faster checkout.</p>
      <AccountForm mode="register" next={next} />
    </div>
  );
}
