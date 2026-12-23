import { getImageProps } from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { BrandSeal } from "@/components/site/brand-lockup";
import { Cover } from "@/components/site/cover";
import { HomeGoldStreaks } from "@/components/site/home-gold-streaks";
import { ProductCard } from "@/components/site/product-card";
import { HomeReveal } from "@/components/site/home-reveal";
import { cleanHomeHref, homeVisibleSections, type HomeSectionId } from "@/lib/home-layout";
import type { HomePageData } from "@/lib/queries";

const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;

const benefits = [
  {
    title: "Precision Engineering",
    icon: (
      <svg {...iconProps} className="h-5 w-5 sm:h-6 sm:w-6">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
      </svg>
    ),
  },
  {
    title: "Builds IQ & Focus",
    icon: (
      <svg {...iconProps} className="h-5 w-5 sm:h-6 sm:w-6">
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
      </svg>
    ),
  },
  {
    title: "Premium Materials",
    icon: (
      <svg {...iconProps} className="h-5 w-5 sm:h-6 sm:w-6">
        <path d="M6 4h12l3 5-9 11L3 9l3-5Z" />
        <path d="M3 9h18M9 4l3 16M15 4l-3 16" />
      </svg>
    ),
  },
  {
    title: "For Every Generation",
    icon: (
      <svg {...iconProps} className="h-5 w-5 sm:h-6 sm:w-6">
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9.5" r="2.3" />
        <path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5M15 14.2c2.6-.4 4.8 1.2 5.5 4.3" />
      </svg>
    ),
  },
] as const;

const steps = [
  {
    title: "Choose a Puzzle",
    text: "Browse mechanical, logical and educational puzzles and pick your challenge.",
    icon: (
      <svg {...iconProps} className="h-6 w-6">
        <path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.5a1.5 1.5 0 0 0 1.4-1.1L20.5 8H6.6" strokeLinejoin="round" />
        <circle cx="9.5" cy="19.5" r="1.2" />
        <circle cx="17" cy="19.5" r="1.2" />
      </svg>
    ),
  },
  {
    title: "Place Your Order",
    text: "Add to cart and pay online at checkout. We ship across India.",
    icon: (
      <svg {...iconProps} className="h-6 w-6">
        <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </svg>
    ),
  },
  {
    title: "Challenge Yourself",
    text: "Solve at your own pace. Stuck? Our solution guides keep you moving.",
    icon: (
      <svg {...iconProps} className="h-6 w-6">
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" />
      </svg>
    ),
  },
] as const;

const heroImageCommon = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
const { props: heroDesktopProps } = getImageProps({
  ...heroImageCommon,
  src: "/brand/home-hero-bg.webp",
  width: 2560,
  height: 1440,
  quality: 70,
});
// srcSet is omitted when images are unoptimized, so fall back to the plain src.
const heroDesktop = heroDesktopProps.srcSet ?? heroDesktopProps.src;
const { props: heroMobile } = getImageProps({
  ...heroImageCommon,
  src: "/brand/home-hero-bg-mobile.webp",
  width: 1080,
  height: 1700,
  quality: 70,
});

export function HomeView({ data }: { data: HomePageData }) {
  const { categories, featured, solution, settings } = data;
  const showcase = featured.filter((item) => item.kind === "puzzle").slice(0, 8);
  const guideImage = solution?.image || featured.find((item) => item.image)?.image || "/media/puzzle/img_1937.webp";
  const sections = homeVisibleSections(settings.homeSections, settings.homeHiddenSections);
  const ctaHref = cleanHomeHref(settings.homeCtaHref) ?? "/puzzles";
  const ctaExternal = /^https?:\/\//i.test(ctaHref);

  return (
    <div className="relative bg-[#08090B] text-[#F5F3EB]">
      <section className="home-hero relative isolate flex h-[76svh] min-h-[32rem] max-h-[46rem] flex-col overflow-hidden sm:h-[82svh]">
        <div aria-hidden="true" className="absolute inset-0">
          {settings.homeBannerImage ? (
            <Cover src={settings.homeBannerImage} alt="" priority quality={75} sizes="100vw" className="home-hero-photo scale-[1.04]" />
          ) : (
            <picture>
              <source media="(orientation: landscape), (min-width: 1024px)" srcSet={heroDesktop} sizes="100vw" />
              <img {...heroMobile} alt="" className="home-hero-photo absolute inset-0 h-full w-full scale-[1.04] object-cover object-center" />
            </picture>
          )}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_38%_at_50%_58%,rgba(8,9,11,0.85)_0%,rgba(8,9,11,0.4)_65%,rgba(8,9,11,0.1)_100%)] sm:bg-[radial-gradient(ellipse_55%_60%_at_50%_50%,rgba(8,9,11,0.82)_0%,rgba(8,9,11,0.55)_55%,rgba(8,9,11,0.25)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.7)_0%,transparent_28%,transparent_72%,#08090B_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(212,175,55,0.14),transparent_42%)]" />
          <HomeGoldStreaks variant="footer" />
        </div>

        <div className="relative z-[1] mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-12 pt-16 text-center sm:px-6 sm:pb-14 sm:pt-20">
          <div className="home-enter flex w-full flex-col items-center">
            <BrandSeal size="sm" />
            {settings.homeEyebrow ? (
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37] sm:mt-5 sm:text-[11px]">{settings.homeEyebrow}</p>
            ) : null}
            <h1 className="mt-3 max-w-[19rem] font-[family-name:var(--font-syne)] text-[1.75rem] font-bold leading-[1.12] tracking-tight text-[#F5F3EB] [text-wrap:balance] sm:max-w-2xl sm:text-[2.75rem] lg:text-[3.25rem]">
              {settings.homeTitle}
              {settings.homeTitleAccent ? <span className="text-[#D4AF37]"> {settings.homeTitleAccent}</span> : null}
            </h1>
            {settings.homeSubtitle ? (
              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#d8d3c6] sm:gap-3 sm:text-xs sm:tracking-[0.22em]">
                <span aria-hidden="true" className="hidden h-px w-10 bg-gradient-to-r from-transparent to-[#D4AF37]/70 sm:block" />
                {settings.homeSubtitle.split("·").map((part, index) => (
                  <Fragment key={index}>
                    {index ? <span className="text-[#D4AF37]">·</span> : null}
                    {part.trim()}
                  </Fragment>
                ))}
                <span aria-hidden="true" className="hidden h-px w-10 bg-gradient-to-l from-transparent to-[#D4AF37]/70 sm:block" />
              </p>
            ) : null}
            {settings.homeCtaLabel ? (
              <Link
                href={ctaHref}
                prefetch={!ctaExternal}
                {...(ctaExternal ? { target: "_blank", rel: "noreferrer" } : {})}
                className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-8 text-sm font-bold text-[#14110a] shadow-[0_12px_30px_-12px_rgba(212,175,55,0.8)] transition hover:bg-[#e2c14f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F3EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090B] active:scale-[0.98]"
              >
                {settings.homeCtaLabel} <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="pb-14 sm:pb-20">
        {sections.map((id) => (
          <Fragment key={id}>{block(id)}</Fragment>
        ))}
      </div>
    </div>
  );

  function block(id: HomeSectionId): ReactNode {
    switch (id) {
      case "benefits":
        return (
      <div
        className={`relative z-[2] mx-auto w-full max-w-6xl px-4 sm:px-6 ${sections[0] === "benefits" ? "-mt-8 sm:-mt-10" : "pt-12 sm:pt-16"}`}
      >
        <ul className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#151515] sm:grid-cols-4">
          {benefits.map((item, index) => (
            <li
              key={item.title}
              className={`flex items-center gap-2.5 px-3 py-3 sm:justify-center sm:gap-3 sm:px-4 sm:py-4 ${index % 2 ? "border-l border-[#D4AF37]/15" : ""} ${
                index > 1 ? "border-t border-[#D4AF37]/15 sm:border-t-0" : ""
              } ${index === 2 ? "sm:border-l" : ""}`}
            >
              <span className="shrink-0 text-[#D4AF37]">{item.icon}</span>
              <span className="text-xs font-semibold leading-tight text-[#F5F3EB] sm:text-sm">{item.title}</span>
            </li>
          ))}
        </ul>
      </div>
        );
      case "featured":
        return (
      <section className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <SectionHeading
          title={
            <>
              Featured <span className="text-[#D4AF37]">Puzzles</span>
            </>
          }
          text="Discover our most popular wooden IQ puzzles."
          href="/puzzles"
          action="View All Puzzles"
        />
        {showcase.length ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
            {showcase.map((item, index) => (
              <HomeReveal
                key={item.id}
                delay={index * 50}
                className={`h-full min-w-0 ${showcase.length % 2 && index === showcase.length - 1 ? "hidden md:block" : ""}`}
              >
                <ProductCard item={item} />
              </HomeReveal>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#151515] px-5 py-8 text-center">
            <p className="text-sm text-[#bdb7aa]">No puzzles published yet.</p>
            <Link href="/puzzles" className="mt-3 inline-flex rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-bold text-[#14110a]">
              View shop
            </Link>
          </div>
        )}
      </section>
        );
      case "categories":
        if (!categories.length) return null;
        return (
        <section className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
          <SectionHeading
            title={
              <>
                Browse by <span className="text-[#D4AF37]">Category</span>
              </>
            }
          />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {categories.map((category, index) => (
              <HomeReveal key={category.id} delay={index * 45} className="min-w-0">
                <Link
                  href={`/puzzles?category=${encodeURIComponent(category.slug)}`}
                  prefetch={false}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#151515] outline-none transition hover:border-[#D4AF37]/55 focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                >
                  <Cover
                    src={category.coverImage || "/media/puzzle/img_1937.webp"}
                    alt=""
                    quality={70}
                    sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 46vw"
                    className="transition duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#08090B]/95 via-[#08090B]/30 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                    <span className="line-clamp-2 min-w-0 text-[13px] font-semibold leading-tight text-[#F5F3EB] sm:text-sm">{category.name}</span>
                    <span aria-hidden="true" className="text-[#D4AF37] transition group-hover:translate-x-0.5">
                      →
                    </span>
                  </span>
                </Link>
              </HomeReveal>
            ))}
            <HomeReveal delay={categories.length * 45} className={`h-full min-w-0 ${exploreSpan(categories.length + 1)}`}>
              <Link
                href="/puzzles"
                prefetch
                className="group flex h-full min-h-14 items-center justify-center gap-3 rounded-2xl py-3 border border-[#D4AF37]/30 bg-[#151515] text-[#D4AF37] outline-none transition hover:border-[#D4AF37]/60 hover:bg-[#1a1a1a] focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full border border-[#D4AF37]/50 transition group-hover:translate-x-0.5">→</span>
                <span className="text-sm font-semibold">Explore All</span>
              </Link>
            </HomeReveal>
          </div>
        </section>
        );
      case "steps":
        return (
      <section className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="text-center">
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">How It Works</h2>
          <p className="mt-2 text-sm text-[#bdb7aa]">Get started in 3 simple steps.</p>
        </div>
        <ol className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-5">
          {steps.map((step, index) => (
            <li key={step.title} className="relative">
              <HomeReveal delay={index * 80} className="h-full">
                <div className="flex h-full items-start gap-4 rounded-2xl border border-[#D4AF37]/15 bg-[#151515] p-4 sm:flex-col sm:items-center sm:p-6 sm:text-center">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full border border-[#D4AF37]/45 text-[#D4AF37]">
                    {step.icon}
                    <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#D4AF37] text-[10px] font-bold text-[#14110a]">
                      {index + 1}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#F5F3EB]">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[#bdb7aa]">{step.text}</p>
                  </div>
                </div>
              </HomeReveal>
              {index < steps.length - 1 ? (
                <span aria-hidden="true" className="absolute -right-4 top-1/2 z-[1] hidden -translate-y-1/2 text-[#D4AF37]/70 sm:block">
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
        );
      case "guide":
        return (
      <section className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <HomeReveal>
          <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#151515]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_50%,rgba(212,175,55,0.16),transparent_45%)]" />
            <div className="relative grid items-center gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:gap-8 sm:p-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-10">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Solution Guides</p>
                <h2 className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">Need Help Solving?</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-[#bdb7aa]">
                  Explore step-by-step solution guides and videos to crack even the toughest puzzles.
                </p>
                <Link
                  href="/solutions"
                  prefetch
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#D4AF37] px-6 text-sm font-semibold text-[#14110a] transition hover:bg-[#e2c14f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F3EB]"
                >
                  View Guides <span aria-hidden="true">→</span>
                </Link>
              </div>
              <div className="relative hidden aspect-[4/3] overflow-hidden rounded-xl border border-[#D4AF37]/25 sm:block">
                <Cover src={guideImage} alt="" quality={75} sizes="(min-width: 1024px) 352px, 256px" />
              </div>
            </div>
          </div>
        </HomeReveal>
      </section>
        );
    }
  }
}

/** Stretch the "Explore All" tile over the empty slots of the last grid row (2 / 3 / 5 columns). */
function exploreSpan(tiles: number) {
  const fill = (cols: number) => {
    const used = tiles % cols;
    return used === 0 ? 1 : cols - used + 1;
  };
  const base = ["col-span-1", "col-span-2"][fill(2) - 1];
  const sm = ["sm:col-span-1", "sm:col-span-2", "sm:col-span-3"][fill(3) - 1];
  const lg = ["lg:col-span-1", "lg:col-span-2", "lg:col-span-3", "lg:col-span-4", "lg:col-span-5"][fill(5) - 1];
  return `${base} ${sm} ${lg}`;
}

function SectionHeading({ title, text, href, action }: { title: ReactNode; text?: string; href?: string; action?: string }) {
  return (
    <HomeReveal>
      <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
      <h2 className="font-[family-name:var(--font-syne)] text-[1.6rem] font-bold leading-tight text-[#F5F3EB] sm:text-3xl">{title}</h2>
      {text || (href && action) ? (
        <div className="mt-1.5 flex items-center justify-between gap-4">
          {text ? <p className="min-w-0 text-sm text-[#bdb7aa]">{text}</p> : <span />}
          {href && action ? (
            <Link
              href={href}
              prefetch
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/50 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/10 sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">View All</span>
              <span className="hidden sm:inline">{action}</span>
              <span aria-hidden="true">→</span>
            </Link>
          ) : null}
        </div>
      ) : null}
    </HomeReveal>
  );
}
