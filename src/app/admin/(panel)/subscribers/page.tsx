import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscribers" };

export default async function SubscribersPage() {
  const subscribers = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" } });
  const emails = subscribers.map((person) => person.email.toLowerCase());
  const users = emails.length
    ? await prisma.user.findMany({
        where: { email: { in: emails } },
        select: { id: true, email: true },
      })
    : [];
  const userByEmail = new Map(users.map((user) => [user.email.toLowerCase(), user.id]));

  return (
    <>
      <AdminHeader title="Subscribers" description="People who asked for a solution or joined the newsletter." />
      <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {subscribers.map((person) => {
          const customerId = userByEmail.get(person.email.toLowerCase());
          return (
            <li key={person.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="text-white">{person.email}</p>
                {person.name ? <p className="mt-1 text-xs text-muted">{person.name}</p> : null}
              </div>
              <div className="text-right">
                <p className="text-muted">{formatDate(person.createdAt)}</p>
                {customerId ? (
                  <Link href={`/admin/customers/${customerId}`} className="mt-1 inline-block text-accent-soft">
                    Open CRM
                  </Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {subscribers.length ? null : <p className="mt-4 text-sm text-muted">No subscribers yet.</p>}
    </>
  );
}
