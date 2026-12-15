import type { Metadata } from "next";
import Link from "next/link";
import { IntegrationsForm } from "@/components/admin/integrations-form";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { getIntegrationStatus, getStoreCommerce } from "@/lib/store-config";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsPage({ searchParams }: SearchProps) {
  await requirePermission("integrations:manage");
  const [settings, commerce, params] = await Promise.all([getSettings(), getStoreCommerce(), searchParams]);
  const status = getIntegrationStatus(commerce);

  return (
    <>
      <AdminHeader
        title="Integrations"
        description="Payment keys & notify hooks. Secrets stay in env."
      />
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        {status.map((item) => (
          <div key={item.id} className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">{item.kind}</p>
                <p className="mt-0.5 text-sm font-semibold text-neutral-950">{item.name}</p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  item.status === "active"
                    ? "bg-emerald-50 text-emerald-700"
                    : item.status === "configured"
                      ? "bg-sky-50 text-sky-700"
                      : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {item.status}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-neutral-500">{item.detail}</p>
          </div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/settings" className="text-[#9a7b1f]">Website</Link>
        <Link href="/admin/settings/commerce" className="text-[#9a7b1f]">Commerce</Link>
        <span className="font-semibold text-neutral-950">Integrations</span>
      </div>
      <IntegrationsForm settings={settings} saved={firstParam(params.saved) === "1"} />
    </>
  );
}
