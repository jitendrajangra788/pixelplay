import type { Metadata } from "next";
import Link from "next/link";
import { PasswordForm } from "@/components/admin/password-form";
import { AdminHeader } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/auth";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Change password" };

export default async function AdminPasswordPage() {
  const actor = await requireAdmin();

  return (
    <>
      <AdminHeader
        title="Change password"
        description="Update the sign-in password for your admin account."
        action={
          <Link href="/admin" className={ghostButtonClass}>
            ← Dashboard
          </Link>
        }
      />
      <PasswordForm email={actor.email} />
    </>
  );
}
