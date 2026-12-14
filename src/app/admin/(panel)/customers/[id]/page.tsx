import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerDisableForm, CustomerNoteForm, CustomerTagsForm } from "@/components/admin/customer-forms";
import { AdminHeader } from "@/components/admin/shell";
import { getAdminCustomer } from "@/lib/admin-customers";
import type { IdProps } from "@/lib/page-types";
import { orderCode, statusLabel } from "@/lib/order-tracking";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Customer" };

export default async function AdminCustomerDetailPage({ params }: IdProps) {
  const { id } = await params;
  const data = await getAdminCustomer(id);
  if (!data) notFound();

  const { user, enquiries, subscribed, guestOrders, lifetimeCents, paidOrderCount } = data;
  const hasAccount = Boolean(user.passwordHash);

  return (
    <>
      <AdminHeader
        title={user.name || user.email}
        description={`${user.email}${user.disabled ? " · Disabled" : hasAccount ? " · Registered" : " · Contact / unlock stub"}`}
      />

      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/customers" className="text-[#9a7b1f]">
          ← All customers
        </Link>
        {subscribed ? <span className="text-muted">On subscriber list</span> : <span className="text-muted">Not subscribed</span>}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Lifetime spend", value: formatMoney(lifetimeCents) },
          { label: "Paid orders", value: String(paidOrderCount) },
          { label: "Reviews", value: String(user.reviews.length) },
          { label: "Solution downloads", value: String(user.downloads.length) },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted">{item.label}</p>
            <p className="mt-1 text-xl font-semibold text-neutral-950">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Profile</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Name</dt>
                <dd className="text-neutral-900">{user.name || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="text-neutral-900">{user.email}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd className="text-neutral-900">{user.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Joined</dt>
                <dd className="text-neutral-900">{formatDate(user.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Address</dt>
                <dd className="whitespace-pre-line text-neutral-900">{user.address || "—"}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-neutral-200 pt-4">
              <CustomerDisableForm id={user.id} disabled={user.disabled} />
              {!hasAccount ? (
                <p className="mt-2 text-xs text-muted">No storefront password yet — solution unlock or guest contact only.</p>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Orders</h2>
            <ul className="mt-4 divide-y divide-neutral-200">
              {user.orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                  <div>
                    <Link href={`/admin/orders/${order.id}`} className="font-medium text-[#9a7b1f] hover:text-[#8f7320] hover:underline">
                      {orderCode(order.id)}
                    </Link>
                    <p className="mt-1 text-muted">
                      {statusLabel(order.status)} · {formatDate(order.createdAt)}
                    </p>
                    <p className="mt-1 text-xs text-muted">{order.items.map((item) => `${item.quantity}× ${item.title}`).join(", ")}</p>
                  </div>
                  <p className="text-neutral-900">{formatMoney(order.totalCents)}</p>
                </li>
              ))}
            </ul>
            {user.orders.length ? null : <p className="mt-3 text-sm text-muted">No linked orders yet.</p>}
            {guestOrders.length ? (
              <div className="mt-5 border-t border-neutral-200 pt-4">
                <h3 className="text-sm font-semibold text-neutral-950">Guest orders with this email</h3>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {guestOrders.map((order) => (
                    <li key={order.id}>
                      <Link href={`/admin/orders/${order.id}`} className="text-[#9a7b1f]">
                        {orderCode(order.id)}
                      </Link>
                      {" · "}
                      {statusLabel(order.status)} · {formatMoney(order.totalCents)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Reviews</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {user.reviews.map((review) => (
                <li key={review.id} className="border-b border-neutral-200 pb-3 last:border-0">
                  <p className="text-neutral-900">
                    {review.rating}/5 ·{" "}
                    <Link href={`/puzzles/${review.puzzle.slug}`} className="text-[#9a7b1f]">
                      {review.puzzle.name}
                    </Link>
                  </p>
                  <p className="mt-1 text-muted">{review.body || "No written review."}</p>
                </li>
              ))}
            </ul>
            {user.reviews.length ? null : <p className="mt-3 text-sm text-muted">No reviews yet.</p>}
          </section>
        </div>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Tags</h2>
            <div className="mt-4">
              <CustomerTagsForm id={user.id} tags={user.tags} />
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Internal note</h2>
            <div className="mt-4">
              <CustomerNoteForm id={user.id} adminNote={user.adminNote} />
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Enquiries</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {enquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <p className="text-neutral-900">{enquiry.subject}</p>
                  <p className="mt-1 text-muted line-clamp-2">{enquiry.message}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(enquiry.createdAt)} · {enquiry.read ? "Read" : "Unread"}
                  </p>
                </li>
              ))}
            </ul>
            {enquiries.length ? null : <p className="mt-3 text-sm text-muted">No enquiries from this email.</p>}
            <Link href="/admin/enquiries" className="mt-4 inline-block text-sm text-[#9a7b1f]">
              Open enquiries inbox
            </Link>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-neutral-950">Solution downloads</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {user.downloads.map((download) => (
                <li key={download.id} className="text-muted">
                  <Link href={`/puzzles/${download.puzzle.slug}`} className="text-[#9a7b1f]">
                    {download.puzzle.name}
                  </Link>
                  {" · "}
                  {formatDate(download.createdAt)}
                </li>
              ))}
            </ul>
            {user.downloads.length ? null : <p className="mt-3 text-sm text-muted">No downloads yet.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
