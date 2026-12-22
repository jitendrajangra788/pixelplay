import type { Metadata } from "next";
import { AdminFormCard } from "@/components/admin/list-ui";
import { PasswordForm } from "@/components/admin/password-form";
import { AdminHeader } from "@/components/admin/shell";
import { TwoFactorCard } from "@/components/admin/two-factor-card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatTotpSecret, totpUri } from "@/lib/totp";

export const metadata: Metadata = { title: "Account security" };

export default async function AdminPasswordPage() {
  const actor = await requireAdmin();
  const admin = await prisma.admin.findUnique({
    where: { id: actor.id },
    select: { totpEnabled: true, totpSecret: true },
  });
  const enabled = Boolean(admin?.totpEnabled);
  const pendingSecret = !enabled ? admin?.totpSecret ?? "" : "";

  return (
    <>
      <AdminHeader title="Account security" description="Password and 2-step login for your admin account." />
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <PasswordForm email={actor.email} />
        <AdminFormCard title="2-step login" description="Authenticator app code at every sign-in.">
          <TwoFactorCard
            enabled={enabled}
            secret={pendingSecret}
            formattedSecret={formatTotpSecret(pendingSecret)}
            uri={pendingSecret ? totpUri(pendingSecret, actor.email) : ""}
          />
        </AdminFormCard>
      </div>
    </>
  );
}
