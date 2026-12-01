import Link from "next/link";
import { NewsletterForm } from "@/components/site/newsletter";
import { ProductCard } from "@/components/site/product-card";
import { Cover } from "@/components/site/cover";
import type { CatalogCard } from "@/lib/catalog";
import { getHomePage } from "@/lib/queries";
import { storeButtonClass } from "@/lib/styles";

export default async function HomePage() {
  const { categories, featured, arrivals, heroImage, heroAlt, solution } = await getHomePage();

  return (
    <>
      <section className="bg-[linear-gradient(180deg,#fbfbfe_0%,#f3f0ff_100%)]">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <h1 className="max-w-xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#172044] sm:text-5xl lg:text-6xl">
              Challenge Your Mind with Amazing <span className="text-[#5125D5]">Puzzles!</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-[#5d6b88] sm:text-lg">
              Shop premium puzzles and find easy solutions for every brain teaser.
            </p>
            <Link href="/puzzles" className={`${storeButtonClass} mt-6`}>
              Explore Puzzles
            </Link>
          </div>
          <div className="relative">
            <div className="relative mx-auto aspect-[5/4] max-w-xl overflow-hidden rounded-[2rem] bg-[#efeafc]">
              <Cover src={heroImage} alt={heroAlt} priority sizes="(min-width: 1024px) 42vw, 100vw" />
            </div>
            <p className="absolute -right-1 top-6 grid h-24 w-24 place-items-center rounded-full bg-[#5125D5] px-3 text-center text-sm font-semibold leading-5 text-white shadow-sm sm:right-2">
              Challenge Solve Evolve
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {categories.map((category) => (
            <Link key={category.id} href={`/categories/${category.slug}`} className="flex items-center gap-3 rounded-2xl border border-[#e7e9f2] bg-white px-3 py-3 hover:border-[#5125D5]">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f4f1ff]">
                <Cover src={category.coverImage} alt="" sizes="48px" />
              </span>
              <span className="line-clamp-2 text-sm font-semibold text-[#172044]">{category.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <ProductSection title="Featured Puzzles" href="/puzzles" action="View all" items={featured} />

      <section className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="grid items-center gap-6 overflow-hidden rounded-[1.75rem] bg-[#f3efff] p-6 sm:grid-cols-[1fr_0.8fr] sm:p-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#172044]">Popular Solutions</h2>
            <p className="mt-2 text-[#5d6b88]">Step-by-step guides, videos and more!</p>
            <Link href={solution?.href || "/videos"} className={`${storeButtonClass} mt-5`}>
              View Solutions
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
            <Cover src={solution?.image || heroImage} alt={solution?.title || ""} sizes="(min-width: 1024px) 30vw, 100vw" />
          </div>
        </div>
        <div className="rounded-[1.75rem] border border-[#e7e9f2] bg-white p-6 sm:p-8">
          <h2 className="font-display text-3xl font-semibold text-[#172044]">How It Works?</h2>
          <ol className="mt-6 space-y-5">
            {[
              ["1. Browse Puzzles", "Find a puzzle from the shop.", "/puzzles"],
              ["2. Learn Solutions", "Open the matching guide or video.", "/solutions"],
              ["3. Have Fun!", "Keep the ones you want and come back for more.", "/how-to-play"],
            ].map(([title, text, href]) => (
              <li key={title}>
                <Link href={href} className="block hover:text-[#5125D5]">
                  <p className="font-semibold text-[#172044]">{title}</p>
                  <p className="mt-1 text-sm text-[#5d6b88]">{text}</p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ProductSection title="New Arrivals" href="/puzzles" action="View all" items={arrivals} />

      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-[1.75rem] bg-[#f3efff] px-6 py-10 sm:px-10">
          <h2 className="font-display text-3xl font-semibold text-[#172044]">Get New Puzzles & Brain Challenges</h2>
          <p className="mt-2 max-w-lg text-sm text-[#5d6b88]">One email when a new puzzle or solution is published. Unsubscribe any time by writing to the studio.</p>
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
        <h2 className="font-display text-2xl font-semibold text-[#172044] sm:text-3xl">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-[#5125D5]">{action}</Link>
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
