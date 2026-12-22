import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cover } from "@/components/site/cover";
import { EmptyNote } from "@/components/site/chrome";
import { WhatsAppIcon } from "@/components/site/whatsapp-float";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { getSettings } from "@/lib/queries";
import { cn, firstParam, withQuery } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Puzzle solutions",
  alternates: { canonical: "/solutions" },
  description: "Step-by-step solution guides and videos for A3 IQ wooden puzzles — try first, then unlock the answer when you are ready.",
};

type Status = "" | "ready" | "soon";

export default async function SolutionsPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const rawStatus = firstParam(params.status);
  const status: Status = rawStatus === "ready" || rawStatus === "soon" ? rawStatus : "";
  const [entries, settings] = await Promise.all([loadSolutions(), getSettings()]);

  const needle = q.toLowerCase();
  const inScope = entries.filter((item) => (!category || item.categorySlug === category) && (!needle || item.name.toLowerCase().includes(needle)));
  const shown = inScope.filter((item) => !status || (status === "ready" ? item.ready : !item.ready));
  const readyCount = entries.filter((item) => item.ready).length;
  const videoCount = entries.filter((item) => item.ready && item.video).length;
  const categories = Array.from(new Map(entries.map((item) => [item.categorySlug, item.category])).entries()).map(([slug, name]) => ({ slug, name }));
  const filtering = Boolean(q || category || status);
  const wa = settings.discord.includes("wa.me")
    ? settings.discord
    : whatsappLink(settings.whatsappNumber || settings.contactPhone, "Hi! I'm stuck on a puzzle and need help with the solution.");

  const statusTabs: { value: Status; label: string; count: number }[] = [
    { value: "", label: "All puzzles", count: inScope.length },
    { value: "ready", label: "Guide ready", count: inScope.filter((item) => item.ready).length },
    { value: "soon", label: "Coming soon", count: inScope.filter((item) => !item.ready).length },
  ];

  return (
    <div className="relative overflow-hidden bg-[#08090B] text-[#F5F3EB]">
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-6rem] h-80 w-[38rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[#D4AF37]/16 blur-3xl" />
        </div>
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-8 pt-10 text-center sm:px-6 sm:pb-10 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f0d56a] sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f0d56a]" aria-hidden="true" />
            Solution center
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-syne)] text-[2.15rem] font-bold leading-[1.1] sm:text-5xl lg:text-[3.4rem]">
            Stuck? We&apos;ve got the <span className="lux-gold-text">answer</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-7 text-[#c9c2b4]">
            Step-by-step guides and videos for A3 puzzles. Give it a real try first — then unlock the solution whenever you are ready.
          </p>

          <form method="get" className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#12100c]/90 p-1.5 pl-4 shadow-[0_20px_50px_-30px_rgba(212,175,55,0.5)] focus-within:border-[#D4AF37]/70">
            {category ? <input type="hidden" name="category" value={category} /> : null}
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 shrink-0 text-[#9a9080]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="9" cy="9" r="5.5" />
              <path d="M13.5 13.5 17 17" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Find your puzzle…"
              aria-label="Search puzzle solutions"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#f3eee4] outline-none placeholder:text-[#8a8276]"
            />
            <button
              type="submit"
              className="lux-shine h-10 shrink-0 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
            >
              Search
            </button>
          </form>
        </div>

        <ul className="relative mx-auto grid w-full max-w-3xl grid-cols-3 gap-2.5 px-4 sm:gap-4 sm:px-6">
          {[
            { value: String(entries.length), label: "Puzzles covered" },
            readyCount ? { value: String(readyCount), label: "Guides ready" } : { value: String(categories.length), label: "Categories" },
            videoCount ? { value: String(videoCount), label: "Video walkthroughs" } : { value: "1:1", label: "Studio help" },
          ].map((stat) => (
            <li key={stat.label} className="lux-card rounded-2xl px-2 py-4 text-center sm:py-5">
              <p className="lux-gold-text font-[family-name:var(--font-syne)] text-2xl font-bold sm:text-3xl">{stat.value}</p>
              <p className="mt-1 text-[11px] leading-4 text-[#9a9080] sm:text-xs">{stat.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="text-center">
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold sm:text-3xl">
            How it <span className="lux-gold-text">works</span>
          </h2>
          <p className="mt-1.5 text-sm text-[#bdb7aa]">The fun is in the struggle — the guide is your safety net.</p>
        </div>
        <ol className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {steps.map((step, index) => (
            <li key={step.title} className="lux-card flex gap-4 rounded-2xl p-5 sm:flex-col sm:gap-0 sm:p-6">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#D4AF37]/25 to-[#D4AF37]/5 text-[#f0d56a] ring-1 ring-[#D4AF37]/30">
                {step.icon}
                <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-gradient-to-b from-[#f0d56a] to-[#b8902a] text-[10px] font-bold text-[#14110a]">
                  {index + 1}
                </span>
              </span>
              <div className="min-w-0 sm:mt-4">
                <h3 className="font-semibold text-[#F5F3EB]">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#a69d8f]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="guides" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-14 sm:px-6 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span aria-hidden="true" className="mb-3 block h-0.5 w-10 rounded-full bg-[#D4AF37]" />
            <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold sm:text-3xl">
              Find your <span className="lux-gold-text">guide</span>
            </h2>
          </div>
          {filtering ? (
            <Link href="/solutions#guides" className="text-xs font-semibold text-[#e4c65a] underline-offset-4 hover:underline">
              Clear filters
            </Link>
          ) : null}
        </div>

        <div className={cn("lux-card mt-5 rounded-2xl p-2", !readyCount && categories.length < 2 && "hidden")}>
          <div className={cn("grid grid-cols-3 gap-1.5", !readyCount && "hidden")}>
            {statusTabs.map((tab) => (
              <Link
                key={tab.label}
                href={`${withQuery("/solutions", { q, category, status: tab.value || undefined })}#guides`}
                aria-current={status === tab.value ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2.5 text-center text-xs font-semibold transition sm:flex-row sm:gap-2 sm:text-sm",
                  status === tab.value
                    ? "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]"
                    : "text-[#d7cfc2] hover:bg-white/5 hover:text-[#f0d56a]",
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 text-[11px]", status === tab.value ? "bg-black/15" : "bg-[#D4AF37]/12 text-[#d4af37]")}>{tab.count}</span>
              </Link>
            ))}
          </div>
          {categories.length > 1 ? (
            <nav
              aria-label="Puzzle categories"
              className={cn(
                "flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden",
                readyCount ? "mt-2 border-t border-[#D4AF37]/10 pt-3" : "pt-1",
              )}
            >
              <Link
                href={`${withQuery("/solutions", { q, status: status || undefined })}#guides`}
                aria-current={!category ? "page" : undefined}
                className={cn(chipClass, !category ? chipActive : chipIdle)}
              >
                All categories
              </Link>
              {categories.map((item) => (
                <Link
                  key={item.slug}
                  href={`${withQuery("/solutions", { q, category: item.slug, status: status || undefined })}#guides`}
                  aria-current={category === item.slug ? "page" : undefined}
                  className={cn(chipClass, category === item.slug ? chipActive : chipIdle)}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>

        {shown.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {shown.map((item) => (
              <li key={item.slug} className="min-w-0">
                <Link
                  href={item.ready ? `/puzzles/${item.slug}/solution` : `/puzzles/${item.slug}`}
                  className="lux-card group flex h-full flex-col overflow-hidden rounded-2xl"
                >
                  <div className="relative aspect-square overflow-hidden bg-white">
                    <Cover src={item.image} alt="" quality={75} sizes="(min-width: 1280px) 18rem, (min-width: 1024px) 22rem, 50vw" className="transition duration-700 group-hover:scale-[1.06]" />
                    <span
                      className={cn(
                        "absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] shadow-md sm:left-3 sm:top-3 sm:px-2.5",
                        item.ready ? "bg-emerald-500 text-white" : "bg-black/75 text-[#f0d56a] ring-1 ring-[#f0d56a]/40 backdrop-blur",
                      )}
                    >
                      {item.ready ? "✓ Guide ready" : "Coming soon"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9a9080] sm:text-[11px]">{item.category}</p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-[#F5F3EB] transition group-hover:text-[#f0d56a] sm:text-base">{item.name}</h3>
                    {item.ready ? (
                      <ul className="mt-2 flex flex-wrap gap-1">
                        {item.steps ? <li className={tagClass}>{item.steps} steps</li> : null}
                        {item.video ? <li className={tagClass}>▶ Video</li> : null}
                        {item.pdf ? <li className={tagClass}>PDF</li> : null}
                      </ul>
                    ) : (
                      <p className="mt-2 text-[11px] leading-4 text-[#8a8276] sm:text-xs">The studio is filming this guide.</p>
                    )}
                    <span
                      className={cn(
                        "mt-auto flex items-center justify-center gap-1.5 rounded-full pt-0 text-xs font-semibold transition sm:text-sm",
                        "mt-3 h-9",
                        item.ready
                          ? "lux-shine bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]"
                          : "border border-[#D4AF37]/40 text-[#D4AF37] group-hover:bg-[#D4AF37]/10",
                      )}
                    >
                      {item.ready ? "View solution" : "View puzzle"} <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6">
            <EmptyNote href="/solutions" action="Show all">
              {filtering ? "No puzzles match that search. Try another name or clear the filters." : "Solution guides will appear here as the studio publishes them."}
            </EmptyNote>
          </div>
        )}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-16">
        <div className="lux-card relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f0d56a]">Still stuck?</p>
              <h2 className="mt-2 font-[family-name:var(--font-syne)] text-2xl font-bold leading-tight sm:text-3xl">
                Talk to the people who <span className="lux-gold-text">made it</span>
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#bdb7aa]">
                Guide not out yet, or a step not clicking? Send the puzzle name (and your order number if you have one) — the studio will help you finish it.
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {wa ? (
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
                </a>
              ) : null}
              <Link
                href="/contact#message"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 px-6 py-3 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/10"
              >
                Send a message <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const chipClass =
  "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60 sm:text-sm";
const chipIdle = "border-[#d4af37]/25 bg-[#12100c] text-[#e8e2d6] hover:border-[#d4af37]/60 hover:text-[#e8d48a]";
const chipActive = "border-[#f0d56a]/70 bg-[#D4AF37]/15 text-[#f0d56a]";
const tagClass = "rounded-full bg-[#D4AF37]/12 px-2 py-0.5 text-[10px] font-semibold text-[#e4c65a] sm:text-[11px]";

const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, className: "h-6 w-6", "aria-hidden": true } as const;

const steps: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Try it yourself first",
    text: "Give the puzzle a few honest attempts — the moment it clicks on your own is the best part.",
    icon: (
      <svg {...iconProps}>
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
      </svg>
    ),
  },
  {
    title: "Unlock the guide",
    text: "Open your puzzle's solution page. Some guides only ask for your email to unlock.",
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="10.5" width="14" height="10" rx="2" />
        <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2" />
      </svg>
    ),
  },
  {
    title: "Solve step by step",
    text: "Follow the written steps, watch the video, or download the PDF — peek only as much as you need.",
    icon: (
      <svg {...iconProps}>
        <path d="M5 12.5 9.5 17 19 7.5" />
      </svg>
    ),
  },
];

const loadSolutions = unstable_cache(
  async () => {
    const puzzles = await prisma.puzzle.findMany({
      where: { published: true, category: { active: true } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        slug: true,
        name: true,
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } },
        solution: { select: { published: true, videoUrl: true, pdfUrl: true, _count: { select: { steps: true } } } },
      },
    });
    return puzzles
      .map((puzzle) => {
        const ready = Boolean(puzzle.solution?.published);
        return {
          slug: puzzle.slug,
          name: puzzle.name,
          category: puzzle.category.name,
          categorySlug: puzzle.category.slug,
          image: puzzle.images[0]?.imageUrl ?? "",
          ready,
          steps: ready ? (puzzle.solution?._count.steps ?? 0) : 0,
          video: ready && Boolean(puzzle.solution?.videoUrl),
          pdf: ready && Boolean(puzzle.solution?.pdfUrl),
        };
      })
      .sort((a, b) => Number(b.ready) - Number(a.ready));
  },
  ["solution-center-v1"],
  { revalidate: 60, tags: ["home"] },
);
