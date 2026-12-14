import type { Metadata } from "next";
import { Cover } from "@/components/site/cover";
import { PageHeader, PageShell } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "About",
  description: "Wooden IQ puzzles to challenge, solve, and evolve.",
};

export default async function AboutPage() {
  const settings = await getSettings();

  return (
    <PageShell>
      <section className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <PageHeader
            eyebrow="Challenge · Solve · Evolve"
            title="Wooden puzzles for curious minds."
            text="A3 IQ Puzzles is a catalog of premium wooden IQ puzzles — with solution guides so you can always find your way out."
          />
        </div>
        <div className="relative min-w-0">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[1.25rem] border border-[#d4af37]/20 bg-[#1a1612] sm:rounded-[1.5rem]">
            <Cover
              src={settings.aboutImage || settings.heroImage || "/media/puzzle/img_1995.webp"}
              alt=""
              priority
              sizes="(min-width: 1024px) 42vw, 100vw"
            />
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-3 sm:mt-14 sm:grid-cols-3 sm:gap-4">
        {[
          ["Wooden craft", "Real catalog pieces built for hands-on play."],
          ["Clear solutions", "Guides when published, so stuck never means stuck forever."],
          ["Easy shipping", "Free delivery on orders over ₹4,200."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] px-5 py-6 sm:px-5 sm:py-7">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-[#f3eee4]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#9a9080]">{text}</p>
          </div>
        ))}
      </section>
    </PageShell>
  );
}
