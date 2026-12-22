import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/site/faq-list";
import { EmptyNote, PageHeader, PageShell, SurfaceCard } from "@/components/site/chrome";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/queries";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";

export const metadata: Metadata = {
  title: "FAQ",
  alternates: { canonical: "/faq" },
  description: "Answers to common questions about shipping, solutions, returns, and the A3 IQ Puzzle shop.",
};

export default async function FaqPage() {
  const [faqs, settings] = await Promise.all([
    prisma.faq.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    getSettings(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageShell>
        <PageHeader
          eyebrow="Help"
          title="Frequently asked questions"
          text="Shipping, solutions, exchange-only policy, and online payment — clear answers from A3 IQ Puzzle."
          actions={
            <>
              <Link href="/contact" className={storeButtonClass}>
                Contact
              </Link>
              <Link href="/shipping" className={storeGhostClass}>
                Shipping & returns
              </Link>
            </>
          }
        />

        <div className="mx-auto mt-8 max-w-3xl sm:mt-10">
          {faqs.length ? (
            <FaqList items={faqs} headingLevel={2} />
          ) : (
            <EmptyNote href="/contact" action="Contact us">
              No published questions right now. Message the studio and we will help.
            </EmptyNote>
          )}
        </div>

        <SurfaceCard className="relative mx-auto mt-8 max-w-3xl overflow-hidden p-5 sm:mt-10 sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#c9a227] to-transparent" />
          <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold text-[#f3eee4]">Still need help?</h2>
          <p className="mt-2 text-sm leading-6 text-[#9a9080]">
            Write to {settings.contactEmail || "the studio"} and we will get back with a clear answer.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/contact" className={storeButtonClass}>
              Contact
            </Link>
            <Link href="/shipping" className={storeGhostClass}>
              Shipping & returns
            </Link>
          </div>
        </SurfaceCard>
      </PageShell>
    </>
  );
}
