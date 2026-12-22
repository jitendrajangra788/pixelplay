import type { Metadata } from "next";
import { CampaignForm } from "@/components/admin/campaign-form";
import { AdminFormCard } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import {
  AT_RISK_DAYS,
  AUDIENCE_LABELS,
  CAMPAIGN_AUDIENCES,
  getCampaignAudienceCounts,
  parseCampaignAudience,
  VIP_SPEND_CENTS,
} from "@/lib/admin-customers";
import { requirePermission } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";
import type { SearchProps } from "@/lib/page-types";
import { firstParam, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Email campaign" };

export default async function CustomerCampaignPage({ searchParams }: SearchProps) {
  await requirePermission("customers:manage");
  const params = await searchParams;
  const counts = await getCampaignAudienceCounts();
  const audiences = CAMPAIGN_AUDIENCES.map((id) => ({ id, label: AUDIENCE_LABELS[id], count: counts[id] }));

  return (
    <>
      <AdminHeader
        title="Email a segment"
        description="Win back quiet customers, thank VIPs, or announce new puzzles."
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.8fr)] xl:items-start">
        <AdminFormCard title="Compose">
          <CampaignForm
            audiences={audiences}
            defaultAudience={parseCampaignAudience(firstParam(params.segment))}
            mailReady={mailConfigured()}
          />
        </AdminFormCard>
        <AdminFormCard title="Segments">
          <ul className="space-y-2.5 text-sm">
            <li>
              <p className="font-semibold text-neutral-900">VIP</p>
              <p className="text-xs text-neutral-500">Spent {formatMoney(VIP_SPEND_CENTS)} or more in total.</p>
            </li>
            <li>
              <p className="font-semibold text-neutral-900">Repeat</p>
              <p className="text-xs text-neutral-500">Two or more paid orders.</p>
            </li>
            <li>
              <p className="font-semibold text-neutral-900">At risk</p>
              <p className="text-xs text-neutral-500">Bought before, nothing in the last {AT_RISK_DAYS} days — good for a comeback code.</p>
            </li>
            <li>
              <p className="font-semibold text-neutral-900">Never ordered</p>
              <p className="text-xs text-neutral-500">Created an account or unlocked a solution, but never bought.</p>
            </li>
          </ul>
          <p className="border-t border-neutral-100 pt-2.5 text-[11px] leading-5 text-neutral-500">
            Tip: create a promo code first, then mention it in the message.
          </p>
        </AdminFormCard>
      </div>
    </>
  );
}
