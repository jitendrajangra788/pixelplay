import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { AdminHeader } from "@/components/admin/shell";
import { StatusPill } from "@/components/admin/search";
import { deletePromo } from "@/lib/actions/promos";
import { prisma } from "@/lib/db";
import { buttonClass } from "@/lib/styles";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Promotions" };

function typeLabel(type: string) {
  if (type === "fixed") return "Fixed amount";
  if (type === "free_shipping") return "Free shipping";
  return "Percent";
}

function valueLabel(promo: { type: string; percentOff: number; amountCents: number }) {
  if (promo.type === "percent") return `${promo.percentOff}%`;
  if (promo.type === "fixed") return formatMoney(promo.amountCents);
  return "Free ship";
}

export default async function AdminPromosPage() {
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });
  const now = new Date();

  return (
    <>
      <AdminHeader
        title="Promotions"
        description="Discount codes for checkout — percent, fixed amount, or free shipping."
        action={
          <Link href="/admin/promos/new" className={buttonClass}>
            New promo
          </Link>
        }
      />
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Offer</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Window</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {promos.map((promo) => {
              const expired = Boolean(promo.endsAt && promo.endsAt < now);
              const upcoming = Boolean(promo.startsAt && promo.startsAt > now);
              return (
                <tr key={promo.id} className="border-b border-white/10">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{promo.code}</p>
                    <p className="mt-1 text-xs text-muted">{promo.label || typeLabel(promo.type)}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {valueLabel(promo)}
                    {promo.minSubtotalCents ? ` · min ${formatMoney(promo.minSubtotalCents)}` : ""}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {promo.usedCount}
                    {promo.usageLimit != null ? ` / ${promo.usageLimit}` : ""}
                    {promo.oncePerEmail ? " · 1/email" : ""}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {promo.startsAt || promo.endsAt
                      ? `${promo.startsAt ? formatDate(promo.startsAt) : "—"} → ${promo.endsAt ? formatDate(promo.endsAt) : "—"}`
                      : "Always"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      on={promo.active && !expired}
                      onLabel={upcoming ? "Scheduled" : "Active"}
                      offLabel={expired ? "Expired" : "Inactive"}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/promos/${promo.id}/edit`} className="text-accent-soft">
                      Edit
                    </Link>
                    <div className="mt-2">
                      <DeleteButton action={deletePromo} id={promo.id} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {promos.length ? null : <p className="px-4 py-8 text-sm text-muted">No promo codes yet.</p>}
      </div>
    </>
  );
}
