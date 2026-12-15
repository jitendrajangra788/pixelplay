import type { Metadata } from "next";
import { SeoForm } from "@/components/admin/forms";
import { AdminSettingsTabs } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "SEO settings" };

export default async function SeoPage({ searchParams }: SearchProps) {
  await requirePermission("settings:manage");
  const [settings, params] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <AdminHeader title="SEO settings" description="Default title, description & keywords for pages without their own." />
      <AdminSettingsTabs active="seo" />
      <SeoForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
