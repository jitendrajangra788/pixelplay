import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { HomeReveal } from "@/components/site/home-reveal";
import { prisma } from "@/lib/db";
import { contentOf, parseItems } from "@/lib/page-content";
import { getSettings } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/about" },
  description: "Premium mechanical and logic puzzles from a Jaipur studio — challenge, solve, and evolve with A3 IQ Puzzle.",
};

const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;

const valueIcons = [
  <svg key="idea" {...iconProps} className="h-6 w-6">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
  </svg>,
  <svg key="gem" {...iconProps} className="h-6 w-6">
    <path d="M6 4h12l3 5-9 11L3 9l3-5Z" />
    <path d="M3 9h18M9 4l3 16M15 4l-3 16" />
  </svg>,
  <svg key="book" {...iconProps} className="h-6 w-6">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
    <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5ZM9 8h7M9 11.5h5" />
  </svg>,
  <svg key="chat" {...iconProps} className="h-6 w-6">
    <path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12Z" />
    <path d="M8.5 10.5h7M8.5 14h4" />
  </svg>,
];

function GoldLastWord({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <span className="lux-gold-text">{text}</span>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="lux-gold-text">{last}</span>
    </>
  );
}

export default async function AboutPage() {
  const [settings, puzzleCount, categoryCount, ratingStats, testimonials, showcase] = await Promise.all([
    getSettings(),
    prisma.puzzle.count({ where: { published: true, category: { active: true } } }),
    prisma.category.count({ where: { active: true } }),
    prisma.review.aggregate({ _avg: { rating: true }, _count: true }),
    prisma.review.findMany({
      where: { rating: { gte: 4 }, body: { not: "" }, puzzle: { published: true } },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { user: { select: { name: true } }, puzzle: { select: { name: true, slug: true } } },
    }),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true }, images: { some: {} } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, name: true, slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } },
    }),
  ]);

  const paragraphs = (settings.aboutBody || "").split("\n\n").map((block) => block.trim()).filter(Boolean);
  const lead = paragraphs[0] || "Premium mechanical and logic puzzles from a Jaipur studio, with solution guides so you can always find your way out.";
  const story = paragraphs.slice(1);
  const heroImage = settings.aboutImage || settings.heroImage || "/media/puzzle/img_1995.webp";
  const storyImages = showcase.map((item) => item.images[0]?.imageUrl).filter(Boolean) as string[];
  const values = parseItems(contentOf(settings, "aboutValues"));
  const reasons = parseItems(contentOf(settings, "aboutReasons"));
  const ctaTitle = contentOf(settings, "aboutCtaTitle");
  const ctaText = contentOf(settings, "aboutCtaText");
  const avgRating = ratingStats._avg.rating ?? 0;
  const shipping =
    settings.flatShippingCents > 0 ? `Free over ${formatMoney(settings.freeShippingCents)}` : "Free on every order";

  const stats = [
    { value: String(puzzleCount), label: "Puzzles in the catalog" },
    { value: String(categoryCount), label: "Puzzle collections" },
    ratingStats._count
      ? { value: `${avgRating.toFixed(1)}★`, label: `Average from ${ratingStats._count} reviews` }
      : { value: "Jaipur", label: "Designed & packed here" },
    { value: "Pan-India", label: `Delivery · ${shipping}` },
  ];

  return (
    <div className="relative overflow-hidden bg-[#08090B] text-[#F5F3EB]">
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="absolute -right-20 top-40 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-3xl" />
        </div>
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-12 pt-6 sm:gap-10 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
          <div className="relative order-1 min-w-0 lg:order-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-[#D4AF37]/30 bg-[#151515] shadow-[0_30px_80px_-40px_rgba(212,175,55,0.55)] sm:aspect-[5/4]">
              <Cover src={heroImage} alt="A3 IQ Puzzle studio piece" priority quality={80} sizes="(min-width: 1024px) 42vw, 100vw" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#08090B]/70 via-transparent to-[#08090B]/10" />
              <div aria-hidden="true" className="absolute inset-0 rounded-[1.75rem] ring-1 ring-inset ring-white/10" />
            </div>
            <div className="lux-float absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#141414]/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.95)] backdrop-blur sm:left-6 sm:px-4 sm:py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] text-[#14110a] sm:h-10 sm:w-10">
                <svg {...iconProps} className="h-5 w-5">
                  <path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
              </span>
              <span>
                <span className="block text-sm font-semibold text-[#F5F3EB]">Made in Jaipur</span>
                <span className="block text-xs text-[#9a9080]">Shipped across India</span>
              </span>
            </div>
          </div>

          <div className="order-2 min-w-0 pt-3 lg:order-1 lg:pt-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f0d56a] sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f0d56a]" aria-hidden="true" />
              {settings.tagline || "Challenge · Solve · Evolve"}
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-syne)] text-[2.15rem] font-bold leading-[1.08] text-[#F5F3EB] sm:text-5xl lg:text-[3.4rem]">
              <GoldLastWord text={settings.aboutTitle || "Puzzles built to make you think."} />
            </h1>
            <span aria-hidden="true" className="mt-5 block h-0.5 w-16 rounded-full bg-gradient-to-r from-[#D4AF37] to-transparent" />
            <p className="mt-5 max-w-xl text-[0.95rem] leading-7 text-[#c9c2b4] sm:text-base sm:leading-8">{lead}</p>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
              <Link
                href="/puzzles"
                className="lux-shine inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f0d56a] to-[#c9a227] px-6 text-sm font-bold text-[#14110a] shadow-[0_14px_34px_-12px_rgba(212,175,55,0.85)] transition hover:brightness-110 sm:px-7"
              >
                Shop puzzles <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-white/[0.02] px-6 text-sm font-semibold text-[#F5F3EB] transition hover:bg-[#D4AF37]/10 sm:px-7"
              >
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        <ul className="lux-card grid grid-cols-2 overflow-hidden rounded-2xl lg:grid-cols-4">
          {stats.map((stat, index) => (
            <li
              key={stat.label}
              className={`px-3 py-5 text-center sm:px-4 sm:py-6 ${index % 2 ? "border-l border-[#D4AF37]/15" : ""} ${index > 1 ? "border-t border-[#D4AF37]/15 lg:border-t-0" : ""} ${
                index === 2 ? "lg:border-l" : ""
              }`}
            >
              <p className="lux-gold-text font-[family-name:var(--font-syne)] text-[1.6rem] font-bold leading-tight sm:text-3xl">{stat.value}</p>
              <p className="mt-1 text-[11px] leading-4 text-[#bdb7aa] sm:text-sm sm:leading-5">{stat.label}</p>
            </li>
          ))}
        </ul>
      </div>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:gap-14">
        <HomeReveal className="min-w-0">
          <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">
            Our <span className="lux-gold-text">story</span>
          </h2>
          <div className="mt-4 space-y-4 text-[0.95rem] leading-7 text-[#c9c2b4]">
            {(story.length ? story : [lead]).map((block) => (
              <p key={block.slice(0, 32)} className="whitespace-pre-line">
                {block}
              </p>
            ))}
          </div>
          <p className="mt-6 font-[family-name:var(--font-syne)] text-sm font-semibold tracking-wide text-[#D4AF37]">— Team A3, Jaipur</p>
        </HomeReveal>
        <HomeReveal className="min-w-0">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-2">
            {(storyImages.length >= 3 ? storyImages.slice(0, 3) : [heroImage, heroImage, heroImage]).map((src, index) => (
              <div
                key={`${src}-${index}`}
                className={`relative aspect-square overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#151515] shadow-[0_18px_40px_-28px_rgba(212,175,55,0.5)] ${
                  index === 0 ? "lg:row-span-2 lg:aspect-auto" : ""
                }`}
              >
                <Cover src={src} alt="" quality={80} sizes="(min-width: 1024px) 280px, 33vw" />
                <div aria-hidden="true" className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />
              </div>
            ))}
          </div>
        </HomeReveal>
      </section>

      {values.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <HomeReveal className="text-center">
            <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">
              What we <span className="lux-gold-text">stand for</span>
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#bdb7aa]">The promises behind every puzzle that leaves our studio.</p>
          </HomeReveal>
          <ul className={`mt-7 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 ${values.length >= 4 ? "lg:grid-cols-4" : values.length === 3 ? "lg:grid-cols-3" : ""}`}>
            {values.map((value, index) => (
              <li key={`${value.title}-${index}`} className="min-w-0">
                <HomeReveal delay={index * 70} className="h-full">
                  <div className="lux-card group flex h-full gap-4 rounded-2xl p-4 sm:block sm:p-6">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#D4AF37]/25 to-[#D4AF37]/5 text-[#f0d56a] ring-1 ring-[#D4AF37]/30 transition group-hover:from-[#f0d56a] group-hover:to-[#c9a227] group-hover:text-[#14110a]">
                      {valueIcons[index % valueIcons.length]}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#F5F3EB] sm:mt-4">{value.title}</h3>
                      {value.text ? <p className="mt-1 text-sm leading-6 text-[#bdb7aa] sm:mt-1.5">{value.text}</p> : null}
                    </div>
                  </div>
                </HomeReveal>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {reasons.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <HomeReveal>
            <div className="lux-card relative overflow-hidden rounded-3xl p-5 sm:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#D4AF37]/15 blur-3xl" />
              <div className="relative grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-8">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Why puzzles?</p>
                  <h2 className="mt-2 font-[family-name:var(--font-syne)] text-[1.6rem] font-bold leading-tight text-[#F5F3EB] sm:text-3xl">
                    More than a toy — a workout for your <span className="lux-gold-text">mind</span>.
                  </h2>
                </div>
                <ul className={`grid gap-3 ${reasons.length >= 3 ? "sm:grid-cols-3" : reasons.length === 2 ? "sm:grid-cols-2" : ""}`}>
                  {reasons.map((reason, index) => (
                    <li key={`${reason.title}-${index}`} className="flex gap-3 rounded-2xl border border-[#D4AF37]/15 bg-[#0c0c0c]/80 p-4 sm:block">
                      <span className="lux-gold-text font-[family-name:var(--font-syne)] text-xl font-bold leading-none sm:text-2xl">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#F5F3EB] sm:mt-3">{reason.title}</h3>
                        {reason.text ? <p className="mt-1 text-xs leading-5 text-[#bdb7aa]">{reason.text}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </HomeReveal>
        </section>
      ) : null}

      {showcase.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <HomeReveal className="flex items-end justify-between gap-4">
            <div>
              <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
              <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">
                From the <span className="lux-gold-text">studio</span>
              </h2>
            </div>
            <Link
              href="/puzzles"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/10 sm:text-sm"
            >
              View all <span aria-hidden="true">→</span>
            </Link>
          </HomeReveal>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {showcase.map((item, index) => (
              <li key={item.id} className="min-w-0">
                <HomeReveal delay={index * 60}>
                  <Link
                    href={`/puzzles/${item.slug}`}
                    className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#151515] shadow-[0_18px_40px_-28px_rgba(212,175,55,0.45)] transition hover:border-[#D4AF37]/60 sm:aspect-square"
                  >
                    <Cover
                      src={item.images[0]?.imageUrl}
                      alt=""
                      quality={80}
                      sizes="(min-width: 1024px) 270px, 48vw"
                      className="transition duration-700 group-hover:scale-[1.06]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                      <span className="line-clamp-2 min-w-0 text-[13px] font-semibold leading-snug text-[#F5F3EB] sm:text-sm">{item.name}</span>
                      <span
                        aria-hidden="true"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D4AF37] text-xs text-[#14110a] transition group-hover:translate-x-0.5"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                </HomeReveal>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {testimonials.length ? (
        <section className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <HomeReveal className="text-center">
            <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#F5F3EB] sm:text-3xl">
              Loved by <span className="lux-gold-text">puzzlers</span>
            </h2>
          </HomeReveal>
          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            {testimonials.map((review) => {
              const name = review.user.name || "Customer";
              return (
                <li key={review.id} className="lux-card flex flex-col rounded-2xl p-5">
                  <p className="text-[#f0d56a]" aria-label={`${review.rating} out of 5 stars`}>
                    {"★".repeat(review.rating)}
                    <span className="text-[#3a352c]">{"★".repeat(5 - review.rating)}</span>
                  </p>
                  <p className="mt-3 line-clamp-5 flex-1 text-sm leading-6 text-[#d7cfc2]">“{review.body}”</p>
                  <div className="mt-4 flex items-center gap-3 border-t border-[#D4AF37]/10 pt-4">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] text-sm font-bold uppercase text-[#14110a]">
                      {name.trim().charAt(0) || "C"}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[#F5F3EB]">{name}</span>
                      <Link href={`/puzzles/${review.puzzle.slug}`} className="block truncate text-xs text-[#9a9080] hover:text-[#D4AF37]">
                        on {review.puzzle.name}
                      </Link>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
        <HomeReveal>
          <div className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#2a2414] via-[#151515] to-[#0f0f0f] px-5 py-10 text-center shadow-[0_30px_80px_-40px_rgba(212,175,55,0.5)] sm:px-10 sm:py-14">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(240,213,106,0.28),transparent_55%)]" />
            <div className="relative">
              <h2 className="font-[family-name:var(--font-syne)] text-[1.7rem] font-bold leading-tight text-[#F5F3EB] sm:text-4xl">
                <GoldLastWord text={ctaTitle} />
              </h2>
              {ctaText ? <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#c9c2b4] sm:text-base">{ctaText}</p> : null}
              <div className="mx-auto mt-7 grid max-w-sm grid-cols-1 gap-3 sm:flex sm:max-w-none sm:justify-center">
                <Link
                  href="/puzzles"
                  className="lux-shine inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f0d56a] to-[#c9a227] px-7 text-sm font-bold text-[#14110a] shadow-[0_14px_34px_-12px_rgba(212,175,55,0.85)] transition hover:brightness-110"
                >
                  Shop puzzles <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/solutions"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#D4AF37]/45 px-7 text-sm font-semibold text-[#F5F3EB] transition hover:bg-[#D4AF37]/10"
                >
                  Solution guides
                </Link>
              </div>
            </div>
          </div>
        </HomeReveal>
      </section>
    </div>
  );
}
