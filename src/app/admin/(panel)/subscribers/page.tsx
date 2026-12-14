import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminBadge,
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { compactGhostButtonClass } from "@/lib/styles";
import { firstParam, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscribers" };

type FilterId = "all" | "crm";

function parseFilter(raw: string): FilterId {
  return raw === "crm" ? "crm" : "all";
}

export default async function SubscribersPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = parseFilter(firstParam(params.status) || "all");

  const subscribers = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" } });
  const emails = subscribers.map((person) => person.email.toLowerCase());
  const users = emails.length
    ? await prisma.user.findMany({
        where: { email: { in: emails } },
        select: { id: true, email: true },
      })
    : [];
  const userByEmail = new Map(users.map((user) => [user.email.toLowerCase(), user.id]));

  const withCrm = subscribers.filter((person) => userByEmail.has(person.email.toLowerCase()));
  const withoutCrm = subscribers.filter((person) => !userByEmail.has(person.email.toLowerCase()));

  const filtered = subscribers.filter((person) => {
    if (filter === "crm" && !userByEmail.has(person.email.toLowerCase())) return false;
    if (q) {
      const hay = `${person.email} ${person.name}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <>
      <AdminHeader title="Subscribers" description="People who asked for a solution or joined the newsletter." />

      <AdminStatGrid cols={3}>
        <AdminStat label="Subscribers" value={subscribers.length} />
        <AdminStat label="In CRM" value={withCrm.length} tone="ok" />
        <AdminStat label="List only" value={withoutCrm.length} tone={withoutCrm.length ? "accent" : "neutral"} />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/subscribers"
        q={q}
        placeholder="Search email or name…"
        hidden={{ status: filter === "crm" ? "crm" : "" }}
      />

      <AdminFilterChips
        pathname="/admin/subscribers"
        active={filter}
        q={q}
        items={[
          { id: "all", label: "All", count: subscribers.length },
          { id: "crm", label: "In CRM", count: withCrm.length },
        ]}
      />

      <AdminResultMeta shown={filtered.length} total={subscribers.length} q={q} filter={filter} clearHref="/admin/subscribers" />

      <div className="space-y-3">
        {filtered.map((person) => {
          const customerId = userByEmail.get(person.email.toLowerCase());
          return (
            <AdminListCard key={person.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-neutral-950">{person.email}</p>
                    {customerId ? <AdminBadge tone="ok">CRM</AdminBadge> : <AdminBadge>List only</AdminBadge>}
                  </div>
                  {person.name ? <p className="mt-1 text-sm text-muted">{person.name}</p> : null}
                  <p className="mt-1 text-xs text-neutral-500">Joined {formatDate(person.createdAt)}</p>
                </div>
                {customerId ? (
                  <Link href={`/admin/customers/${customerId}`} className={compactGhostButtonClass}>
                    Open
                  </Link>
                ) : null}
              </div>
            </AdminListCard>
          );
        })}
        {!filtered.length ? (
          <AdminEmpty>{subscribers.length ? "No subscribers match these filters." : "No subscribers yet."}</AdminEmpty>
        ) : null}
      </div>
    </>
  );
}