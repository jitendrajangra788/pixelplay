import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/site/chrome";
import { ProfileForm } from "@/components/site/profile-form";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountProfilePage() {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account/profile");

  return (
    <div>
      <PageHeader
        title="Profile & shipping"
        text="We use these details to prefill checkout and delivery on your next order."
      />
      <div className="mt-6 sm:mt-8">
        <ProfileForm
          defaults={{
            name: account.name,
            email: account.email,
            phone: account.phone,
            address: account.address,
          }}
        />
      </div>
    </div>
  );
}