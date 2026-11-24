import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscribers" };

export default async function SubscribersPage() {
  const subscribers = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <AdminHeader title="Subscribers" description="People who asked for a solution or joined the newsletter." />
      <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {subscribers.map((person) => (
          <li key={person.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-white">{person.email}</span>
            <span className="text-muted">{formatDate(person.createdAt)}</span>
          </li>
        ))}
      </ul>
      {subscribers.length ? null : <p className="mt-4 text-sm text-muted">No subscribers yet.</p>}
    </>
  );
}
