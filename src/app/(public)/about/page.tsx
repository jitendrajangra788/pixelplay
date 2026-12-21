import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { PageHeader, PageShell, StoreTrustStrip, SurfaceCard } from "@/components/site/chrome";
import { getSettings } from "@/lib/queries";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/about" },
  description: "Wooden IQ puzzles to challenge, solve, and evolve — A3 IQ Puzzle, Jaipur.",
};

export default async function AboutPage() {
  const settings = await getSettings();
  const freeShip =
    settings.flatShippingCents > 0
      ? `Free delivery on orders over ${formatMoney(settings.freeShippingCents)}.`
      : "Free delivery on every order.";

  return (
    <PageShell>
      <section className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <PageHeader
            eyebrow={settings.tagline || "Challenge · Solve · Evolve"}
            title={settings.aboutTitle || "Wooden puzzles for curious minds."}
            text={
              settings.aboutBody?.split("\n\n")[0] ||
              "A3 IQ Puzzle is a catalog of premium wooden IQ puzzles — with solution guides so you can always find your way out."
            }
          />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/puzzles" className={storeButtonClass}>
              Shop puzzles
            </Link>
            <Link href="/contact" className={storeGhostClass}>
              Contact studio
            </Link>
          </div>
        </div>
        <div className="relative min-w-0">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[1.25rem] border border-[#d4af37]/20 bg-[#1a1612] shadow-[0_28px_60px_-36px_rgba(201,162,39,0.35)] sm:rounded-[1.5rem]">
            <Cover
              src={settings.aboutImage || settings.heroImage || "/media/puzzle/img_1995.webp"}
              alt=""
              priority
              sizes="(min-width: 1024px) 42vw, 100vw"
            />
          </div>
        </div>
      </section>

      <StoreTrustStrip className="mt-10 sm:mt-12" />

      <section className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4">
        {[
          ["Wooden craft", "Real catalog pieces built for hands-on play."],
          ["Clear solutions", "Guides when published — stuck never means stuck forever."],
          ["Easy shipping", freeShip],
        ].map(([title, text]) => (
          <SurfaceCard key={title} className="px-5 py-6 sm:px-5 sm:py-7">
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-[#f3eee4]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#9a9080]">{text}</p>
          </SurfaceCard>
        ))}
      </section>

      {settings.aboutBody?.includes("\n\n") ? (
        <SurfaceCard className="mt-8 space-y-4 p-5 text-sm leading-7 text-[#b7aea0] sm:mt-10 sm:p-7">
          {settings.aboutBody
            .split("\n\n")
            .slice(1)
            .map((block) => (
              <p key={block.slice(0, 24)} className="whitespace-pre-line">
                {block}
              </p>
            ))}
        </SurfaceCard>
      ) : null}

      {settings.contactAddress ? (
        <p className="mt-8 text-center text-xs leading-5 text-[#7d766a] sm:mt-10">
          Studio / pickup · {settings.contactAddress}
        </p>
      ) : null}
    </PageShell>
  );
}
