import type { Metadata } from "next";
import Link from "next/link";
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
            <a href="/api/admin/newsletter/export" className={compactGhostButtonClass}>
              Export CSV
            </a>
            <Link href="/admin/inventory" className={compactGhostButtonClass}>
              Restock waitlist ({pendingRestock} waiting)
            </Link>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Active subscribers", String(active)],
          ["Total signups", String(total)],
          ["Waiting for restock", String(pendingRestock)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
            <p className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold tabular-nums text-neutral-950">{value}</p>
          </div>
        ))}
      </div>

      <form method="get" className="mb-4 flex w-full gap-2 sm:max-w-md">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search email…"
          className="min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#c9a227]/60"
        />
        <button type="submit" className={compactGhostButtonClass}>
          Search
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {subscribers.length ? (
          <ul className="divide-y divide-neutral-100">
            {subscribers.map((subscriber) => (
              <li key={subscriber.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-neutral-950">{subscriber.email}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {formatDate(subscriber.createdAt)} · {subscriber.source || "footer"}
                  </p>
                </div>
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    subscriber.active ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {subscriber.active ? "Subscribed" : "Unsubscribed"}
                </span>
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
        ) : (
          <p className="px-4 py-12 text-center text-sm text-neutral-500">
            No subscribers yet. The signup form lives in the storefront footer.
          </p>
        )}
      </section>
    </>
  );
}
