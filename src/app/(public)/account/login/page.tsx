import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/site/account-form";
import { PageHeader } from "@/components/site/chrome";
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
      <PageHeader
        eyebrow="Account"
        title="Log in"
        text="Track orders, update your profile, and check out faster next time."
      />
      <div className="mt-6 sm:mt-8">
        <AccountForm mode="login" next={next} />
      </div>
    </div>
  );
}