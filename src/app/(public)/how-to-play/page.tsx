import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/site/faq-list";
import { PageHeader, PageShell, SectionTitle, SurfaceCard } from "@/components/site/chrome";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "How to play",
  alternates: { canonical: "/how-to-play" },
  description: "Browse puzzles, read the details, and unlock solutions when you are ready.",
};

export default async function HowToPlayPage() {
  const [settings, faqs] = await Promise.all([
    getSettings(),
    prisma.faq.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const steps = [
    {
      title: "Browse the catalog",
      text: "Open All puzzles and filter by category to find something that fits your skill.",
      href: "/puzzles",
    },
    {
      title: "Read the puzzle page",
      text: "Photos, materials, solve time, and instructions are on each product page before you add to cart.",
      href: "/puzzles",
    },
    {
      title: "Unlock a solution",
      text: "When a solution is published, open it from the puzzle page. Some guides ask for your email first, then show steps or a PDF.",
      href: "/puzzles?solution=yes",
    },
  ] as const;

  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Guide"
        title="How to play"
        text="Everything you need to explore the shop, solve at your own pace, and get help from the studio."
      />

      <ol className="mt-8 space-y-4 sm:mt-10">
        {steps.map((step, index) => (
          <li key={step.title}>
            <SurfaceCard className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9a227]/15 text-sm font-bold text-[#e8d48a] ring-1 ring-[#c9a227]/30">
                {index + 1}
              </span>
              <div className="min-w-0">
                <Link href={step.href} className="font-semibold text-[#e8d48a] transition hover:text-[#f0d56a]">
                  {step.title}
                </Link>
                <p className="mt-1.5 text-sm leading-6 text-[#b7aea0]">{step.text}</p>
              </div>
            </SurfaceCard>
          </li>
        ))}
      </ol>

      <p className="mt-8 text-sm leading-6 text-[#9a9080]">
        Still stuck? Write to{" "}
        <a className="text-[#e8d48a] underline underline-offset-2 transition hover:text-[#f0d56a]" href={`mailto:${settings.contactEmail}`}>
          {settings.contactEmail}
        </a>
        .
      </p>

      <section className="mt-12 sm:mt-14">
        <SectionTitle title="Common questions" text="Quick answers about shipping, solutions, and checkout." />
        <FaqList items={faqs} />
      </section>
    </PageShell>
  );
}