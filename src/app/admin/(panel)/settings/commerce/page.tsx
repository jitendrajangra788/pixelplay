import type { Metadata } from "next";
import Link from "next/link";
import { CommerceForm } from "@/components/admin/commerce-form";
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
        description="Set flat shipping (0 = free for everyone), free-shipping threshold, tax note, payment methods, and policy copy. Checkout uses these rates live."
      />
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/settings" className="text-[#9a7b1f]">Website</Link>
        <span className="font-semibold text-neutral-950">Commerce</span>
        <Link href="/admin/seo" className="text-[#9a7b1f]">SEO</Link>
        <Link href="/admin/integrations" className="text-[#9a7b1f]">Integrations</Link>
      </div>
      <CommerceForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
