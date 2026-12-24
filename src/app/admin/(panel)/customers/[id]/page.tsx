import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Inbox } from "lucide-react";
import { CustomerDisableForm, CustomerNoteForm, CustomerTagsForm } from "@/components/admin/customer-forms";
import { AdminBadge, AdminFormCard, AdminStat, AdminStatGrid } from "@/components/admin/list-ui";
import { compactGhostButtonClass } from "@/lib/styles";
import { whatsappLink } from "@/lib/whatsapp";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminCustomer } from "@/lib/admin-customers";
import type { IdProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Customer" };

export default async function AdminCustomerDetailPage({ params }: IdProps) {
  await requirePermission("customers:manage");
  const { id } = await params;
  const data = await getAdminCustomer(id);
  if (!data) notFound();

  const { user, enquiries, guestOrders, lifetimeCents, paidOrderCount, aovCents, stats, segment } = data;
  const hasAccount = Boolean(user.passwordHash);
  const phone = user.phone || user.orders.find((order) => order.phone)?.phone || "";
  const whatsapp = whatsappLink(phone, `Hi ${user.name.split(" ")[0] || "there"}, this is A3 IQ Puzzle.`);

  return (
    <>
      <AdminHeader
        title={user.name || user.email}
        description={`${segment.label} · ${user.email}${user.disabled ? " · Disabled" : hasAccount ? " · Registered" : " · Contact stub"}`}
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        <AdminBadge tone={segment.tone}>{segment.label}</AdminBadge>
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer" className={compactGhostButtonClass}>
            WhatsApp
          </a>
        ) : null}
        {phone ? (
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={compactGhostButtonClass}>
            Call
          </a>
        ) : null}
        <a href={`mailto:${user.email}`} className={compactGhostButtonClass}>
          Email
        </a>
      </div>

      <AdminStatGrid cols={4}>
        <AdminStat label="Lifetime value" value={formatMoney(lifetimeCents)} tone={lifetimeCents ? "accent" : "neutral"} />
        <AdminStat label="Paid orders" value={String(paidOrderCount)} />
        <AdminStat label="Avg. order" value={formatMoney(aovCents)} />
        <AdminStat
          label="Last order"
          value={stats ? formatDate(stats.lastOrderAt) : "—"}
          hint={stats ? `First ${formatDate(stats.firstOrderAt)}` : undefined}
        />
      </AdminStatGrid>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-3">
          <AdminFormCard title="Profile">
            <dl className="grid gap-2.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-neutral-500">Name</dt>
                <dd>{user.name || "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Phone</dt>
                <dd>{user.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Joined</dt>
                <dd>{formatDate(user.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] text-neutral-500">Address</dt>
                <dd className="whitespace-pre-line">{user.address || "—"}</dd>
              </div>
            </dl>
            <div className="border-t border-neutral-100 pt-2.5">
              <CustomerDisableForm id={user.id} disabled={user.disabled} />
              {!hasAccount ? (
                <p className="mt-1.5 text-[11px] text-neutral-500">No storefront password yet.</p>
              ) : null}
            </div>
          </AdminFormCard>

          <AdminFormCard title="Orders">
            <ul className="divide-y divide-neutral-100">
              {user.orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm">
                  <div>
                    <Link href={`/admin/orders/${order.id}`} className="font-medium text-[#9a7b1f] hover:underline">
                      {orderCode(order.id)}
                    </Link>
                    <p className="text-[11px] text-neutral-500">
                      {statusLabel(order.status)} · {formatDate(order.createdAt)}
                    </p>
                    <p className="text-[10px] text-neutral-400">
                      {order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}
                    </p>
                  </div>
                  <p className="tabular-nums">{formatMoney(order.totalCents)}</p>
                </li>
              ))}
            </ul>
            {!user.orders.length ? <p className="text-sm text-neutral-500">No linked orders.</p> : null}
            {guestOrders.length ? (
              <div className="border-t border-neutral-100 pt-2.5">
                <p className="text-[11px] font-semibold text-neutral-700">Guest orders (same email)</p>
                <ul className="mt-1.5 space-y-1 text-sm text-neutral-500">
                  {guestOrders.map((order) => (
                    <li key={order.id}>
                      <Link href={`/admin/orders/${order.id}`} className="text-[#9a7b1f] hover:underline">
                        {orderCode(order.id)}
                      </Link>
                      {" · "}
                      {statusLabel(order.status)} · {formatMoney(order.totalCents)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </AdminFormCard>

          <AdminFormCard title="Reviews">
            <ul className="space-y-2 text-sm">
              {user.reviews.map((review) => (
                <li key={review.id} className="border-b border-neutral-100 pb-2 last:border-0 last:pb-0">
                  <p>
                    {review.rating}/5 ·{" "}
                    <Link href={`/puzzles/${review.puzzle.slug}`} className="text-[#9a7b1f] hover:underline">
                      {review.puzzle.name}
                    </Link>
                  </p>
                  <p className="text-[11px] text-neutral-500">{review.body || "No written review."}</p>
                </li>
              ))}
            </ul>
            {!user.reviews.length ? <p className="text-sm text-neutral-500">No reviews yet.</p> : null}
          </AdminFormCard>
        </div>

        <div className="grid gap-3">
          <AdminFormCard title="Tags">
            <CustomerTagsForm id={user.id} tags={user.tags} />
          </AdminFormCard>
          <AdminFormCard title="Internal note">
            <CustomerNoteForm id={user.id} adminNote={user.adminNote} />
          </AdminFormCard>
          <AdminFormCard title="Enquiries">
            <ul className="space-y-2 text-sm">
              {enquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <p className="text-neutral-900">{enquiry.subject}</p>
                  <p className="line-clamp-2 text-[11px] text-neutral-500">{enquiry.message}</p>
                  <p className="text-[10px] text-neutral-400">
                    {formatDate(enquiry.createdAt)} · {enquiry.read ? "Read" : "Unread"}
                  </p>
                </li>
              ))}
            </ul>
            {!enquiries.length ? <p className="text-sm text-neutral-500">No enquiries.</p> : null}
            <Link href="/admin/enquiries" className="inline-flex items-center gap-1 text-xs font-medium text-[#9a7b1f] hover:underline">
              <Inbox className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              View inbox
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </AdminFormCard>
          <AdminFormCard title="Solution downloads">
            <ul className="space-y-1.5 text-sm">
              {user.downloads.map((download) => (
                <li key={download.id} className="text-neutral-500">
                  <Link href={`/puzzles/${download.puzzle.slug}`} className="text-[#9a7b1f] hover:underline">
                    {download.puzzle.name}
                  </Link>
                  {" · "}
                  {formatDate(download.createdAt)}
                </li>
              ))}
            </ul>
            {!user.downloads.length ? <p className="text-sm text-neutral-500">No downloads.</p> : null}
          </AdminFormCard>
        </div>
      </div>
    </>
  );
}
