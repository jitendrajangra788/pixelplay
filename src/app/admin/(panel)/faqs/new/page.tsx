import type { Metadata } from "next";
import Link from "next/link";
import { FaqForm } from "@/components/admin/faq-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "New question" };

export default async function NewFaqPage() {
  const last = await prisma.faq.findFirst({
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  const nextSortOrder = (last?.sortOrder ?? 0) + 10;

  return (
    <>
      <AdminHeader
        title="New question"
        description="This will show on the public /faq accordion as soon as Active is on."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href="/faq" target="_blank" className={ghostButtonClass}>
              View public FAQ
            </Link>
            <Link href="/admin/faqs" className={ghostButtonClass}>
              ← FAQs
            </Link>
          </div>
        }
      />
      <FaqForm nextSortOrder={nextSortOrder} />
    </>
  );
}
