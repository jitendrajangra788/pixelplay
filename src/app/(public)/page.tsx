import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandSeal } from "@/components/site/brand-lockup";
import { BlogCard } from "@/components/site/cards";
import { Cover } from "@/components/site/cover";
import { HomeGoldStreaks } from "@/components/site/home-gold-streaks";
import { HomeProductCard } from "@/components/site/home-product-card";
import { HomeReveal } from "@/components/site/home-reveal";
import { getHomePage } from "@/lib/queries";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const pillars = [
  {
    title: "Precision Engineering",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
      </svg>
    ),
  },
  {
    title: "Builds IQ & Focus",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M7 9.5a5 5 0 0 1 10 0v1.2c0 1.4.6 2.4 1.5 3.3H5.5c.9-.9 1.5-1.9 1.5-3.3V9.5Z" />
        <path d="M9.5 18.2h5M10.5 20.2h3" />
      </svg>
    ),
  },
  {
    title: "Premium Materials",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" />
        <path d="M12 12 20 8.5M12 12v8M12 12 4 8.5" />
      </svg>
    ),
  },
  {
    title: "For Every Generation",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M7 12a5 5 0 0 1 8.5-3.5" />
        <path d="M17 12a5 5 0 0 1-8.5 3.5" />
        <path d="M14.5 6.2 15.8 4.2 17.6 5.7" />
        <path d="M9.5 17.8 8.2 19.8 6.4 18.3" />
      </svg>
    ),
  },
] as const;

export default async function HomePage() {
  const { categories, featured, solution, posts } = await getHomePage();
  const showcase = featured.slice(0, 8);
  const featuredImages = new Set(showcase.map((item) => item.image).filter(Boolean));
  const bannerSrc =
    [...categories.map((category) => category.coverImage), ...featured.map((item) => item.image)].find(
      (src) => src && !featuredImages.has(src),
    ) ||
    showcase[0]?.image ||
    "/media/puzzle/img_1937.webp";

  return (
    <div className="relative bg-[#050505] text-[#f3eee4]">
      <section className="home-hero relative isolate flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0">
          <Image
            src="/brand/home-hero-bg.webp"
            alt=""
            fill
            priority
            quality={70}
            sizes="100vw"
            className="home-hero-photo scale-[1.04] object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,5,5,0.62)_0%,rgba(5,5,5,0.22)_38%,rgba(5,5,5,0.5)_70%,rgba(5,5,5,0.94)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_0%,rgba(5,5,5,0.45)_70%,rgba(5,5,5,0.85)_100%)]" />
          <HomeGoldStreaks variant="footer" />
        </div>

        <div className="relative z-[1] flex min-h-0 flex-1 flex-col">
          <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-4 pt-16 text-center sm:px-6 sm:pb-5 sm:pt-[4.25rem]">
            <div className="home-enter relative flex w-full flex-col items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[36%] h-[14rem] w-[14rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,212,106,0.18)_0%,transparent_68%)] sm:h-[18rem] sm:w-[18rem]"
              />

              <BrandSeal size="sm" />

              <p className="relative mt-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#e8d48a] sm:mt-4 sm:text-[11px] sm:tracking-[0.32em]">
                Challenge · Solve · Evolve
              </p>

              <h1 className="relative mt-2 max-w-[17rem] font-[family-name:var(--font-syne)] text-[1.15rem] font-bold uppercase leading-[1.28] tracking-[0.1em] text-white sm:mt-2 sm:max-w-2xl sm:text-[clamp(1.45rem,3.4vw,2.05rem)] sm:leading-[1.22] sm:tracking-[0.14em]">
                Premium Intelligence Puzzles
              </h1>

              <p className="relative mt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#d7cfc2] sm:text-[11px] sm:tracking-[0.26em]">
                Mechanical <span className="mx-1.5 text-[#c9a227]">·</span> Logical{" "}
                <span className="mx-1.5 text-[#c9a227]">·</span> Educational
              </p>

              <div className="relative mt-4 flex w-full justify-center">
                <Link
                  href="/puzzles"
                  prefetch
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e4c65a] px-7 py-3.5 font-[family-name:var(--font-syne)] text-[0.78rem] font-bold uppercase leading-none tracking-[0.1em] text-[#1a1408] shadow-[0_10px_28px_-10px_rgba(228,198,90,0.75)] transition hover:bg-[#f0d56a] active:scale-[0.98] sm:text-[0.82rem]"
                >
                  Shop Now
                  <span aria-hidden="true" className="text-base leading-none">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="home-hero-dock relative z-[2] shrink-0 border-t border-[#d4af37]/25">
            <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-2 px-3 py-3 sm:grid-cols-4 sm:gap-0 sm:px-6 sm:py-5 lg:px-8">
              {pillars.map((item, index) => (
                <div
                  key={item.title}
                  className={`flex flex-col items-center gap-2 rounded-xl border border-[#d4af37]/20 bg-white/[0.03] px-2.5 py-2.5 text-center sm:flex-row sm:rounded-none sm:border-0 sm:bg-transparent sm:px-4 sm:py-1 sm:text-left sm:justify-center lg:gap-3.5 lg:px-5 ${
                    index > 0 ? "sm:border-l sm:border-[#d4af37]/20" : ""
                  }`}
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c9a227]/15 text-[#f0d56a] ring-1 ring-[#d4af37]/45 sm:h-12 sm:w-12">
                    {item.icon}
                  </span>
                  <p className="font-[family-name:var(--font-syne)] text-[10px] font-bold uppercase leading-snug tracking-[0.06em] text-[#f3eee4] sm:text-[12px] sm:tracking-[0.1em] lg:text-[13px]">
                    {item.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative border-b border-[#d4af37]/12 bg-[#080808]">
        <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-12 lg:py-16">
          <HomeReveal className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227] sm:text-[11px] sm:tracking-[0.24em]">Catalog</p>
              <h2 className="home-section-title mt-2 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold tracking-[-0.02em] text-white sm:mt-2.5 sm:text-[2.15rem]">
                Browse the shop
              </h2>
            </div>
            <Link href="/puzzles" prefetch className="home-inline-link mt-7 hidden shrink-0 sm:inline-flex sm:mt-9">
              Shop all
              <span aria-hidden="true">→</span>
            </Link>
          </HomeReveal>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-7 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6 lg:gap-4">
            {categories.map((category, index) => (
              <HomeReveal key={category.id} delay={index * 45}>
                <Link href={`/puzzles?category=${encodeURIComponent(category.slug)}`} prefetch={false} className="home-category group block min-w-0">
                  <span className="home-category-tile relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#14110e] ring-1 ring-[#d4af37]/25 transition duration-500 sm:rounded-2xl">
                    <span className="relative block h-[70%] w-[70%] overflow-hidden rounded-lg bg-[#1a1612] sm:rounded-xl">
                      <Cover
                        src={category.coverImage || (category.slug === "iq-puzzles" ? "/media/puzzle/img_1937.webp" : "/media/puzzle/img_1995.webp")}
                        alt={category.name}
                        quality={70}
                        sizes="140px"
                        className="home-category-media transition duration-700 ease-out"
                      />
                    </span>
                  </span>
                  <span className="mt-1.5 block px-0.5 text-center text-xs font-semibold leading-snug tracking-tight text-[#f3eee4] transition group-hover:text-[#f0d56a] sm:mt-2.5 sm:text-sm sm:leading-normal">
                    {category.name}
                  </span>
                </Link>
              </HomeReveal>
            ))}
          </div>
          <Link href="/puzzles" prefetch className="home-inline-link mt-4 inline-flex sm:hidden">
            Shop all
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="relative bg-[#050505]">
        <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-12 lg:py-16">
          <HomeReveal className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227] sm:text-[11px] sm:tracking-[0.24em]">Bestsellers</p>
              <h2 className="home-section-title mt-2 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold tracking-[-0.02em] text-white sm:mt-2.5 sm:text-[2.15rem]">
                Featured puzzles
              </h2>
            </div>
            <Link href="/puzzles" prefetch className="home-inline-link mb-1 hidden sm:inline-flex">
              Shop all
              <span aria-hidden="true">→</span>
            </Link>
          </HomeReveal>

          <div className="mt-4 sm:mt-6">
            {showcase.length ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                {showcase.map((item, index) => (
                  <HomeReveal key={item.id} delay={index * 50} className="h-full min-w-0">
                    <HomeProductCard item={item} />
                  </HomeReveal>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-8 text-center">
                <p className="text-sm text-[#b7aea0]">No puzzles published yet.</p>
                <Link
                  href="/puzzles"
                  className="mt-3 inline-flex rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#1a1408]"
                >
                  Open shop
                </Link>
              </div>
            )}
          </div>
          <Link href="/puzzles" prefetch className="home-inline-link mt-4 inline-flex sm:hidden">
            Shop all
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {solution ? (
        <section className="relative border-y border-[#d4af37]/12 bg-[#0a0a0a]">
          <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
            <HomeReveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227] sm:text-[11px] sm:tracking-[0.24em]">
                  Watch
                </p>
                <h2 className="home-section-title mt-2 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold tracking-[-0.02em] text-white sm:mt-2.5 sm:text-[2.15rem]">
                  Featured film
                </h2>
              </div>
              <Link href="/videos" prefetch className="home-inline-link hidden sm:inline-flex">
                All videos
                <span aria-hidden="true">→</span>
              </Link>
            </HomeReveal>
            <HomeReveal delay={80} className="mt-5 sm:mt-6">
              <Link
                href={solution.href}
                prefetch
                className="group flex max-w-xl flex-col overflow-hidden rounded-2xl border border-[#d4af37]/22 bg-[#12100c] shadow-[0_18px_40px_-32px_rgba(0,0,0,0.85)] transition hover:-translate-y-0.5 hover:border-[#c9a227]/45 sm:max-w-2xl sm:flex-row"
              >
                <span className="relative aspect-video w-full shrink-0 overflow-hidden bg-[#1a1612] sm:aspect-auto sm:h-auto sm:w-[15.5rem] lg:w-[17rem]">
                  <Cover
                    src={solution.image}
                    alt=""
                    quality={70}
                    sizes="(min-width: 640px) 272px, 90vw"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/10" />
                  <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#e4c65a] text-[#1a1408] shadow-lg transition group-hover:scale-105">
                    <svg viewBox="0 0 20 20" className="ml-0.5 h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                      <path d="M6 4.5v11l9-5.5-9-5.5Z" />
                    </svg>
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-2 px-4 py-4 sm:px-5 sm:py-5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c9a227]">
                    {solution.category}
                  </span>
                  <span className="font-[family-name:var(--font-syne)] text-lg font-bold leading-snug tracking-tight text-[#f3eee4] transition group-hover:text-[#e8d48a] sm:text-xl">
                    {solution.title}
                  </span>
                  {solution.blurb ? (
                    <span className="line-clamp-2 text-sm leading-6 text-[#9a9080]">{solution.blurb}</span>
                  ) : null}
                  <span className="mt-1 text-sm font-medium text-[#c9a227] transition group-hover:text-[#e8d48a]">
                    Watch now →
                  </span>
                </span>
              </Link>
            </HomeReveal>
            <Link href="/videos" prefetch className="home-inline-link mt-4 inline-flex sm:hidden">
              All videos
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      ) : null}

      {posts.length ? (
        <section className="relative bg-[#050505]">
          <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
            <HomeReveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227] sm:text-[11px] sm:tracking-[0.24em]">
                  From the studio
                </p>
                <h2 className="home-section-title mt-2 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold tracking-[-0.02em] text-white sm:mt-2.5 sm:text-[2.15rem]">
                  Latest stories
                </h2>
              </div>
              <Link href="/blog" prefetch className="home-inline-link hidden sm:inline-flex">
                All posts
                <span aria-hidden="true">→</span>
              </Link>
            </HomeReveal>
            <div className="mt-5 grid gap-6 sm:mt-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, index) => (
                <HomeReveal key={post.id} delay={index * 60} className="h-full min-w-0">
                  <BlogCard
                    href={`/blog/${post.slug}`}
                    title={post.title}
                    excerpt={post.excerpt}
                    category={post.category.name}
                    image={post.featuredImage}
                    date={post.createdAt}
                  />
                </HomeReveal>
              ))}
            </div>
            <Link href="/blog" prefetch className="home-inline-link mt-4 inline-flex sm:hidden">
              All posts
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      ) : null}

      <section className="relative border-y border-[#d4af37]/12 bg-[#0a0a0a]">
        <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
          <HomeReveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9a227] sm:text-[11px] sm:tracking-[0.24em]">Start here</p>
            <h2 className="home-section-title mt-2 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold tracking-[-0.02em] text-white sm:mt-2.5 sm:text-[2.15rem]">
              How it works
            </h2>
            <ol className="mt-4 grid gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-4">
              {[
                ["01", "Choose a puzzle", "Browse mechanical, logical, and educational shelves."],
                ["02", "Solve at your pace", "Build focus with precision-crafted challenges."],
                ["03", "Open the guide", "Stuck? Solution guides keep the journey moving."],
              ].map(([step, label, text], index) => (
                <li key={label} className="list-none">
                  <HomeReveal delay={index * 90}>
                    <div className="h-full rounded-xl border border-[#d4af37]/20 bg-[#12100c] px-4 py-4 transition hover:-translate-y-1 hover:border-[#d4af37]/45 sm:rounded-2xl sm:px-5 sm:py-5">
                      <p className="text-xs font-semibold tracking-[0.16em] text-[#f0d56a]">{step}</p>
                      <p className="mt-2 text-base font-semibold text-white">{label}</p>
                      <p className="mt-2 text-sm leading-6 text-[#b7aea0]">{text}</p>
                    </div>
                  </HomeReveal>
                </li>
              ))}
            </ol>
          </HomeReveal>
        </div>
      </section>

      <section className="relative bg-[#050505] pb-10 sm:pb-16">
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
          <HomeReveal>
            <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#111111] sm:rounded-[1.75rem]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(201,162,39,0.22),transparent_42%)]"
              />
              <div className="relative grid items-center gap-4 px-4 py-6 sm:gap-8 sm:px-10 sm:py-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-12 lg:py-12">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f0d56a] sm:text-[11px] sm:tracking-[0.26em]">
                    Challenge · Solve · Evolve
                  </p>
                  <h2 className="home-section-title mt-2 max-w-md font-[family-name:var(--font-syne)] text-[clamp(1.35rem,6vw,2.5rem)] font-bold tracking-[-0.03em] text-white sm:mt-3">
                    Think Deeper. Solve Smarter.
                  </h2>
                  <p className="mt-2.5 max-w-md text-sm leading-6 text-[#b7aea0] sm:mt-3">
                    Premium mechanical, logical, and educational puzzles for every generation.
                  </p>
                  <Link
                    href="/puzzles"
                    prefetch
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-[0.72rem] font-bold uppercase leading-normal tracking-[0.12em] text-[#1a1408] transition hover:brightness-110 sm:mt-6 sm:px-6 sm:py-3 sm:text-[0.75rem]"
                  >
                    Shop Now
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
                <div className="relative mx-auto hidden w-full max-w-sm sm:block lg:max-w-none">
                  <div className="relative aspect-[5/4] overflow-hidden rounded-[1.35rem] bg-[#1a1612] ring-1 ring-[#d4af37]/35">
                    <Cover src={bannerSrc} alt="" quality={80} sizes="(min-width: 1024px) 28vw, 80vw" className="scale-[1.03]" />
                  </div>
                </div>
              </div>
            </div>
          </HomeReveal>
        </div>
      </section>
    </div>
  );
}
