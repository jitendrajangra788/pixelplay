import type { Metadata } from "next";
import { Cover } from "@/components/site/cover";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "About",
  description: "Wooden puzzles to challenge, solve and evolve.",
};

export default async function AboutPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <section className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="text-sm font-semibold text-black">Challenge · Solve · Evolve</p>
          <h1 className="mt-3 max-w-xl text-[1.85rem] font-semibold leading-[1.08] tracking-tight text-black sm:mt-4 sm:text-4xl md:text-5xl">
            Wooden puzzles to challenge, solve and evolve.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-neutral-500 sm:mt-5 sm:text-base">
            A3 IQ Puzzles is a catalog of wooden IQ puzzles, with solution guides for each piece so you can always find your way out.
          </p>
        </div>
        <div className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[1.25rem] bg-neutral-100 sm:rounded-[1.5rem]">
            <Cover src={settings.aboutImage || settings.heroImage || "/media/puzzle/img_1995.webp"} alt="" priority sizes="(min-width: 1024px) 42vw, 100vw" />
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          ["Wooden", "Real catalog pieces."],
          ["Solutions", "Guides when published."],
          ["Shipping", "Free over ₹4,200."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-2xl bg-neutral-100 px-5 py-6">
            <h2 className="text-lg font-semibold text-black">{title}</h2>
            <p className="mt-2 text-sm text-neutral-500">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
