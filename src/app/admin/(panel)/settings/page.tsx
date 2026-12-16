import type { Metadata } from "next";
import { WebsiteForm } from "@/components/admin/website-form";
import { AdminSettingsTabs } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Website settings" };

export default async function SettingsPage({ searchParams }: SearchProps) {
  await requirePermission("settings:manage");
  const [settings, params] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <AdminHeader
        title="Website settings"
        description="Brand, About, Contact & social — live on the storefront from this admin."
      />
      <AdminSettingsTabs active="website" />
      <WebsiteForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
