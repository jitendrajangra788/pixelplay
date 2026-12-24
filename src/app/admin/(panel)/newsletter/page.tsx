import type { Metadata } from "next";
import Link from "next/link";
import { AdminBadge, AdminEmpty, AdminSearchBar, AdminStat, AdminStatGrid } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { deleteSubscriber, setSubscriberActive } from "@/lib/actions/marketing";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { compactGhostButtonClass } from "@/lib/styles";
import { firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterAdminPage({ searchParams }: SearchProps) {
  await requirePermission("customers:manage");
  const params = await searchParams;
  const query = firstParam(params.q).trim().toLowerCase();

  const [total, active, subscribers, pendingRestock] = await Promise.all([
    prisma.newsletterSubscriber.count(),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
    prisma.newsletterSubscriber.findMany({
      where: query ? { email: { contains: query } } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.restockRequest.count({ where: { notifiedAt: null } }),
  ]);

  return (
    <>
      <AdminHeader
        title="Newsletter"
        description="Subscribers who signed up in the footer. Export the list any time for your mail tool."
        action={
          <div className="flex flex-wrap gap-2">
            <form action="/api/admin/newsletter/export" method="get">
              <button type="submit" className={compactGhostButtonClass}>
                Export CSV
              </button>
            </form>
            <Link href="/admin/inventory" className={compactGhostButtonClass}>
              Restock waitlist ({pendingRestock} waiting)
            </Link>
          </div>
        }
      />

      <AdminStatGrid cols={3}>
        <AdminStat label="Active subscribers" value={active} tone={active ? "ok" : "neutral"} />
        <AdminStat label="Total signups" value={total} />
        <AdminStat label="Waiting for restock" value={pendingRestock} tone={pendingRestock ? "warn" : "neutral"} />
      </AdminStatGrid>

      <AdminSearchBar action="/admin/newsletter" q={query} placeholder="Search email…" />

      {subscribers.length ? (
        <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <ul className="divide-y divide-neutral-100">
            {subscribers.map((subscriber) => (
              <li key={subscriber.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#fcfbf7] sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-neutral-950">{subscriber.email}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {formatDate(subscriber.createdAt)} · {subscriber.source || "footer"}
                  </p>
                </div>
                <AdminBadge tone={subscriber.active ? "ok" : "neutral"}>{subscriber.active ? "Subscribed" : "Unsubscribed"}</AdminBadge>
                <form action={setSubscriberActive} className="flex gap-2">
                  <input type="hidden" name="id" value={subscriber.id} />
                  <input type="hidden" name="active" value={subscriber.active ? "0" : "1"} />
                  <button type="submit" className={compactGhostButtonClass}>
                    {subscriber.active ? "Unsubscribe" : "Resubscribe"}
                  </button>
                </form>
                <form action={deleteSubscriber}>
                  <input type="hidden" name="id" value={subscriber.id} />
                  <button type="submit" className="inline-flex min-h-9 items-center rounded-full border border-rose-200 px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 sm:min-h-0">
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <AdminEmpty>{query ? "No subscribers match this email." : "No subscribers yet. The signup form lives in the storefront footer."}</AdminEmpty>
      )}
    </>
  );
}
