import type { Metadata } from "next";
import { CommerceForm } from "@/components/admin/commerce-form";
import { AdminSettingsTabs } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Commerce settings" };

export default async function CommerceSettingsPage({ searchParams }: SearchProps) {
  await requirePermission("settings:manage");
  const [settings, params] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <AdminHeader
        title="Commerce settings"
        description="Currency, shipping, tax note, online payments, and store policies."
      />
      <AdminSettingsTabs active="commerce" />
      <CommerceForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
