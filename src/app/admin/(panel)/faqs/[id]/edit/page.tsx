import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqForm } from "@/components/admin/faq-form";
import { AdminHeader } from "@/components/admin/shell";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Edit question" };

export default async function EditFaqPage({ params }: IdProps) {
  const { id } = await params;
  const faq = await prisma.faq.findUnique({ where: { id } });
  if (!faq) notFound();

  return (
    <>
      <AdminHeader
        title="Edit question"
        description={faq.question}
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
      {!faq.active ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This question is hidden. Turn on <strong>Active</strong> to show it on /faq.
        </p>
      ) : null}
      <FaqForm faq={faq} />
    </>
  );
}
