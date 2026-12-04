import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/site/faq-list";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "How to play",
  description: "How to browse puzzles, open a solution, and get help from the studio.",
};

export default async function HowToPlayPage() {
  const [settings, faqs] = await Promise.all([
    getSettings(),
    prisma.faq.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold sm:text-4xl text-[#172044]">How to play</h1>
      <ol className="mt-6 space-y-4">
        {[
          ["Browse the catalog", "Open All puzzles and filter by category or difficulty.", "/puzzles"],
          ["Read the puzzle", "Each page shows the photos, description, and solving time when the studio has set them.", "/puzzles"],
          ["Open a solution", "If a solution is published, enter your email when the puzzle asks for it, then follow the steps or download the PDF.", "/solutions"],
        ].map(([title, text, href]) => (
          <li key={title} className="rounded-2xl border border-[#e7e9f2] bg-white p-4">
            <Link href={href} className="font-semibold text-[#172044] hover:text-[#9a7428]">{title}</Link>
            <p className="mt-1 text-sm leading-6 text-[#5d6b88]">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-[#5d6b88]">
        Questions can go to <a className="text-[#9a7428]" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>.
      </p>
      <div className="mt-10">
        <h2 className="font-display text-2xl text-[#172044]">Questions</h2>
        <div className="mt-4">
          <FaqList items={faqs} />
        </div>
      </div>
    </div>
  );
}
