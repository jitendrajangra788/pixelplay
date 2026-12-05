import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { HomeProductCard } from "@/components/site/home-product-card";
import { HomeReveal } from "@/components/site/home-reveal";
import { PremiumBadge } from "@/components/site/premium-badge";
import { getHomePage } from "@/lib/queries";

const trustItems = [
  { title: "Premium Quality", text: "Solid wood, precise cut" },
  { title: "Fast Shipping", text: "Free over ₹4,200" },
  { title: "Secure Payment", text: "Protected checkout" },
  { title: "Solution Guides", text: "Help when you get stuck" },
] as const;

const cardTags = ["Bestseller", "New", "Popular"] as const;

export default async function HomePage() {
  const { categories, featured, heroImage, heroAlt } = await getHomePage();
  const showcase = featured.filter((item) => item.kind === "puzzle").slice(0, 3);
  const heroSrc = heroImage || showcase[0]?.image || "/media/puzzle/img_1995.webp";
  const featuredImages = new Set(showcase.map((item) => item.image).filter(Boolean));
  const bannerSrc =
    [...categories.map((category) => category.coverImage), ...featured.map((item) => item.image)].find(
      (src) => src && !featuredImages.has(src),
    ) || "/media/open-world.webp";

  return (
    <>
      <section className="home-hero relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_0%,rgba(0,0,0,0.045),transparent_42%),radial-gradient(ellipse_at_88%_12%,rgba(0,0,0,0.03),transparent_36%),linear-gradient(180deg,#ffffff_0%,#f7f7f8_58%,#ffffff_100%)]"
        />
        <div
          aria-hidden="true"
          className="home-grid-fade pointer-events-none absolute inset-0 opacity-[0.35]"
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-10 pt-8 sm:gap-10 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-20 lg:pt-14">
          <div className="home-enter max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-500 sm:text-[11px] sm:tracking-[0.28em]">
              Challenge · Solve · Evolve
            </p>
            <h1 className="mt-3 font-[family-name:var(--font-syne)] text-[clamp(2.05rem,9vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.04em] text-neutral-950 sm:mt-4">
              Premium Wooden
              <span className="mt-1 block">IQ Puzzles</span>
            </h1>
            <p className="mt-4 max-w-md text-[0.95rem] leading-7 text-neutral-500 sm:mt-5 sm:text-[1.05rem]">
              Sharpen your mind with beautifully crafted brain teasers.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <Link href="/puzzles" prefetch className="home-btn-primary group">
                Shop Now
                <span aria-hidden="true" className="transition duration-300 group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
              <Link href="/solutions" prefetch className="home-btn-ghost">
                Solution guides
              </Link>
            </div>
          </div>

          <div className="home-enter home-enter-delay relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="home-hero-stage relative aspect-[5/4] overflow-hidden rounded-[1.75rem] bg-[#f0f0f2]">
              <Cover
                src={heroSrc}
                alt={heroAlt || "Premium wooden IQ puzzle"}
                priority
                quality={75}
                sizes="(min-width: 1024px) 42vw, 92vw"
                className="home-hero-photo scale-[1.02]"
              />
              <PremiumBadge className="absolute left-4 top-4 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.45)] sm:left-5 sm:top-5" />
            </div>
            <div
              aria-hidden="true"
              className="mx-auto mt-[-0.35rem] h-3 w-[72%] rounded-full bg-black/[0.07] blur-[10px]"
            />
          </div>
        </div>
      </section>

      <section className="border-y border-neutral-200/80 bg-white" aria-label="Why shop with us">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px bg-neutral-200/70 sm:grid-cols-4">
          {trustItems.map((item) => (
            <div key={item.title} className="bg-white px-4 py-5 sm:px-5 sm:py-6">
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center text-neutral-950" aria-hidden="true">
                  <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="currentColor">
                    <path d="M6 1.2 10.2 6 6 10.8 1.8 6 6 1.2Z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-neutral-950">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-neutral-500 sm:text-[13px]">{item.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <HomeReveal className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400">Browse</p>
              <h2 className="mt-2 font-[family-name:var(--font-syne)] text-[1.7rem] font-bold tracking-[-0.03em] text-neutral-950 sm:text-[2.15rem]">
                Explore Categories
              </h2>
            </div>
            <Link href="/categories" prefetch className="home-inline-link mb-1 hidden sm:inline-flex">
              View All
              <span aria-hidden="true">→</span>
            </Link>
          </HomeReveal>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {categories.map((category, index) => (
              <HomeReveal key={category.id} delay={index * 45}>
                <Link href={`/categories/${category.slug}`} prefetch className="home-category group block">
                  <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#f3f3f5] ring-1 ring-black/[0.04] transition duration-500 group-hover:-translate-y-1 group-hover:bg-[#ececef] group-hover:ring-black/10 group-hover:shadow-[0_22px_40px_-28px_rgba(0,0,0,0.35)]">
                    <span className="relative block h-[68%] w-[68%] overflow-hidden rounded-xl bg-white shadow-[0_10px_24px_-18px_rgba(0,0,0,0.35)]">
                      <Cover
                        src={
                          category.coverImage ||
                          {
                            "iq-puzzles": "/media/puzzle/img_1937.webp",
                            "action-stories": "/media/action.webp",
                            "open-world": "/media/open-world.webp",
                            competitive: "/media/competitive.webp",
                            "retro-rooms": "/media/retro.webp",
                            "setup-lab": "/media/setups.webp",
                          }[category.slug] ||
                          "/media/open-world.webp"
                        }
                        alt={category.name}
                        quality={70}
                        sizes="140px"
                        className="transition duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    </span>
                  </span>
                  <span className="mt-3 block text-center text-sm font-semibold tracking-tight text-neutral-900">
                    {category.name}
                  </span>
                </Link>
              </HomeReveal>
            ))}
          </div>

          <Link href="/categories" prefetch className="home-inline-link mt-6 inline-flex sm:hidden">
            View All
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="bg-[#fafafa]">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <HomeReveal className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400">Bestsellers</p>
              <h2 className="mt-2 font-[family-name:var(--font-syne)] text-[1.7rem] font-bold tracking-[-0.03em] text-neutral-950 sm:text-[2.15rem]">
                Featured puzzles
              </h2>
            </div>
            <Link href="/puzzles" prefetch className="home-inline-link mb-1 hidden sm:inline-flex">
              Shop all
              <span aria-hidden="true">→</span>
            </Link>
          </HomeReveal>

          <div className="mt-8">
            {showcase.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {showcase.map((item, index) => (
                  <HomeReveal key={item.id} delay={index * 70}>
                    <HomeProductCard item={item} tag={cardTags[index]} />
                  </HomeReveal>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10 text-sm text-neutral-500">
                No puzzles have been published yet.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <HomeReveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400">Start here</p>
            <h2 className="mt-2 font-[family-name:var(--font-syne)] text-[1.7rem] font-bold tracking-[-0.03em] text-neutral-950 sm:text-[2.15rem]">
              How it works
            </h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ["01", "Choose a puzzle"],
                ["02", "Solve at your pace"],
                ["03", "Open the guide"],
              ].map(([step, label]) => (
                <li key={label} className="rounded-2xl bg-[#fafafa] px-5 py-6 ring-1 ring-black/[0.04]">
                  <p className="text-xs font-semibold tracking-[0.16em] text-neutral-400">{step}</p>
                  <p className="mt-2 text-base font-semibold text-neutral-950">{label}</p>
                </li>
              ))}
            </ol>
          </HomeReveal>
        </div>
      </section>

      <section className="border-y border-neutral-200/80 bg-[#fafafa]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-10">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold tracking-tight text-neutral-950">Newsletter</h2>
            <p className="mt-1 text-sm text-neutral-500">New puzzles and solution guides.</p>
          </div>
          <div className="flex w-full max-w-md gap-2">
            <input
              type="email"
              placeholder="Email address"
              aria-label="Email address"
              className="min-w-0 flex-1 rounded-full border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-950 outline-none"
            />
            <button type="button" className="home-btn-primary">
              Subscribe
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <HomeReveal>
            <div className="home-banner relative overflow-hidden rounded-[1.75rem] bg-neutral-950 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(255,255,255,0.12),transparent_42%)]"
              />
              <div className="relative grid items-center gap-6 px-5 py-8 sm:gap-8 sm:px-10 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-12 lg:py-14">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/45">
                    Next challenge
                  </p>
                  <h2 className="mt-3 max-w-md font-[family-name:var(--font-syne)] text-[clamp(1.55rem,7vw,2.75rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                    Train Your Brain With Fun Puzzles!
                  </h2>
                  <p className="mt-4 max-w-md text-sm leading-6 text-white/60">
                    Pick a wooden lock, solve at your pace, and keep a shelf that actually makes you think.
                  </p>
                  <Link href="/puzzles" prefetch className="home-btn-on-dark group mt-6 sm:mt-7">
                    Shop Now
                    <span aria-hidden="true" className="transition duration-300 group-hover:translate-x-0.5">
                      →
                    </span>
                  </Link>
                </div>

                <div className="relative mx-auto hidden w-full max-w-sm sm:block lg:max-w-none">
                  <div className="relative aspect-[5/4] overflow-hidden rounded-[1.35rem] bg-white">
                    <Cover
                      src={bannerSrc}
                      alt=""
                      quality={80}
                      sizes="(min-width: 1024px) 28vw, 80vw"
                      className="scale-[1.03]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </HomeReveal>
        </div>
      </section>
    </>
  );
}
