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
        description="Payment methods, PSP public keys, and order notification hooks. Secrets stay in environment variables."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {status.map((item) => (
          <div key={item.id} className="rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">{item.kind}</p>
                <p className="mt-1 font-medium text-neutral-950">{item.name}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
            <p className="mt-3 text-sm text-muted">{item.detail}</p>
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
