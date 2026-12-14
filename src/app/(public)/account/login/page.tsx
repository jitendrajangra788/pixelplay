import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/site/account-form";
import { PageHeader, SurfaceCard } from "@/components/site/chrome";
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
      <SurfaceCard className="mt-6 text-xs leading-6 text-[#b7aea0] sm:mt-8">
        <span className="font-semibold text-[#d7cfc2]">Demo account:</span>{" "}
        <span className="text-[#f3eee4]">demo@a3iq.gg</span> / <span className="text-[#f3eee4]">Demo@12345</span>
      </SurfaceCard>
      <div className="mt-6">
        <AccountForm mode="login" next={next} />
      </div>
    </div>
  );
}