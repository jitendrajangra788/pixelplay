import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/site/profile-form";
import { getAccount } from "@/lib/account";
import { logoutAccount } from "@/lib/actions/account";
import { storeGhostClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountProfilePage() {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account/profile");

  return (
    <div>
      <h2 className="text-2xl font-semibold tracking-tight text-black">Profile & shipping</h2>
      <p className="mt-1 text-sm text-neutral-500">These details prefill checkout the next time you order.</p>
      <div className="mt-6">
        <ProfileForm
          defaults={{
            name: account.name,
            email: account.email,
            phone: account.phone,
            address: account.address,
          }}
        />
      </div>
      <form action={logoutAccount} className="mt-6">
        <button className={storeGhostClass}>Log out</button>
      </form>
    </div>
  );
}
