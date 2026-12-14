import type { Metadata } from "next";
import Link from "next/link";
import { WebsiteForm } from "@/components/admin/forms";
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
      <AdminHeader title="Website settings" description="The public name, hero, about section, contact details, and social links." />
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        <span className="font-semibold text-neutral-950">Website</span>
        <Link href="/admin/settings/commerce" className="text-[#9a7b1f]">Commerce</Link>
        <Link href="/admin/seo" className="text-[#9a7b1f]">SEO</Link>
        <Link href="/admin/integrations" className="text-[#9a7b1f]">Integrations</Link>
      </div>
      <WebsiteForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
