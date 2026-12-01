import Link from "next/link";
import { NewsletterForm } from "@/components/site/newsletter";
import { ProductCard } from "@/components/site/product-card";
import { Cover } from "@/components/site/cover";
import type { CatalogCard } from "@/lib/catalog";
import { getHomePage } from "@/lib/queries";
import { storeGoldClass } from "@/lib/styles";

export default async function HomePage() {
  const { categories, featured, arrivals, heroImage, heroAlt, solution } = await getHomePage();

  return (
    <>
      <section className="bg-[linear-gradient(180deg,#fffaf3_0%,#f6e7c8_100%)] text-[#3a2e1e]">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#9a7428]">Challenge · Solve · Evolve</p>
            <h1 className="mt-4 max-w-xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Wooden IQ puzzles, made to be <span className="text-[#9a7428]">solved.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#6d5c45] sm:text-lg">
              Shop the A3 catalog, open a real puzzle page, and follow the solution when one is published.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/puzzles" className={storeGoldClass}>Shop puzzles</Link>
              <Link href="/how-to-play" className="inline-flex items-center justify-center rounded-full border border-[#c6a15b] bg-white px-5 py-2.5 text-sm font-semibold text-[#6b4e2e]">
                How to play
              </Link>
            </div>
            <ul className="mt-8 grid max-w-lg grid-cols-3 gap-3 text-xs sm:text-sm">
              {[
                ["Wooden", "Real catalog pieces"],
                ["Solutions", "Guides when published"],
                ["Shipping", "Free over ₹4,200"],
              ].map(([title, text]) => (
                <li key={title} className="rounded-2xl border border-[#e4d3ae] bg-white/80 px-3 py-3">
                  <p className="font-semibold text-[#9a7428]">{title}</p>
                  <p className="mt-1 text-[#6d5c45]">{text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="relative mx-auto aspect-[5/4] max-w-xl overflow-hidden rounded-[2rem] bg-[#f6ead2] ring-1 ring-[#c6a15b]">
              <Cover src={heroImage} alt={heroAlt} priority sizes="(min-width: 1024px) 42vw, 100vw" />
            </div>
            <img src="/brand/a3-iq-puzzles.webp" alt="" className="absolute -left-2 bottom-4 h-24 w-24 rounded-2xl bg-[#161411] object-contain ring-2 ring-[#c6a15b] sm:left-2 sm:h-28 sm:w-28" />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {categories.map((category) => (
            <Link key={category.id} href={`/categories/${category.slug}`} className="flex items-center gap-3 rounded-2xl border border-[#e7dfd0] bg-white px-3 py-3 hover:border-[#c6a15b]">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f6f1e4]">
                <Cover src={category.coverImage} alt="" sizes="48px" />
              </span>
              <span className="line-clamp-2 text-sm font-semibold text-[#1c1915]">{category.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <ProductSection title="Featured puzzles" href="/puzzles" action="View all" items={featured} />

      <section className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="grid items-center gap-6 overflow-hidden rounded-[1.75rem] bg-[#f6ead2] p-6 text-[#3a2e1e] sm:grid-cols-[1fr_0.8fr] sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9a7428]">Solutions</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">Open the guide for the puzzle in front of you.</h2>
            <p className="mt-3 text-[#6d5c45]">Step-by-step notes and videos appear when a solution is published.</p>
            <Link href={solution?.href || "/solutions"} className={`${storeGoldClass} mt-5`}>
              View solutions
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white ring-1 ring-[#e4d3ae]">
            <Cover src={solution?.image || heroImage} alt={solution?.title || ""} sizes="(min-width: 1024px) 30vw, 100vw" />
          </div>
        </div>
        <div className="rounded-[1.75rem] border border-[#e7dfd0] bg-white p-6 sm:p-8">
          <h2 className="font-display text-3xl font-semibold text-[#1c1915]">How it works</h2>
          <ol className="mt-6 space-y-5">
            {[
              ["01", "Browse puzzles", "Find a piece from the shop.", "/puzzles"],
              ["02", "Learn the solution", "Open the matching guide or video.", "/solutions"],
              ["03", "Keep going", "Save the ones you want and come back.", "/how-to-play"],
            ].map(([step, title, text, href]) => (
              <li key={step}>
                <Link href={href} className="grid grid-cols-[auto_1fr] gap-3">
                  <span className="font-display text-lg font-semibold text-[#9a7428]">{step}</span>
                  <span>
                    <span className="block font-semibold text-[#1c1915]">{title}</span>
                    <span className="mt-1 block text-sm text-[#5d6b88]">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ProductSection title="New arrivals" href="/puzzles" action="View all" items={arrivals} />

      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-[1.75rem] border border-[#e7dfd0] bg-white px-6 py-10 sm:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9a7428]">The list</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#1c1915]">New puzzles and brain challenges</h2>
          <p className="mt-2 max-w-lg text-sm text-[#5d6b88]">One email when a new puzzle or solution is published.</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}

function ProductSection({
  title,
  href,
  action,
  items,
}: {
  title: string;
  href: string;
  action: string;
  items: CatalogCard[];
}) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold text-[#1c1915] sm:text-3xl">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-[#9a7428]">{action}</Link>
      </div>
      {items.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {items.map((item) => (
            <ProductCard key={`${item.kind}-${item.id}`} item={item} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-[#e1e4ef] bg-white px-5 py-8 text-sm text-[#5d6b88]">No puzzles have been published yet.</p>
      )}
    </section>
  );
}
