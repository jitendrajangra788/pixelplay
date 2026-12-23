import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { EmptyNote, PageShell } from "@/components/site/chrome";
import { Cover } from "@/components/site/cover";
import { Pagination } from "@/components/site/pagination";
import { ProductCard } from "@/components/site/product-card";
import { ShopControls } from "@/components/site/shop-controls";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { puzzleCardInclude, puzzleWhere } from "@/lib/puzzle-query";
import type { SearchProps } from "@/lib/page-types";
import { getSettings, puzzleCard } from "@/lib/queries";
import { parseShopSort, type ShopSort } from "@/lib/shop-sort";
import { freeShippingQualifier } from "@/lib/shipping";
import { cn, firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";

export async function generateMetadata({ searchParams }: SearchProps): Promise<Metadata> {
  const params = await searchParams;
  const slug = firstParam(params.category);
  const category = slug
    ? await prisma.category.findFirst({ where: { slug, active: true }, select: { name: true, slug: true, description: true } })
    : null;
  const searching = Boolean(firstParam(params.q));
  if (category) {
    return {
      title: `${category.name} — Wooden IQ Puzzles`,
      description: category.description || `Shop ${category.name} wooden IQ puzzles and brain teasers online in India.`,
      alternates: { canonical: `/puzzles?category=${encodeURIComponent(category.slug)}` },
      robots: searching ? { index: false, follow: true } : undefined,
    };
  }
  return {
    title: "Shop Wooden IQ Puzzles Online",
    description: "Browse premium wooden IQ puzzles and brain teasers — mechanical, logical, and educational. Fast delivery across India.",
    alternates: { canonical: "/puzzles" },
    robots: searching ? { index: false, follow: true } : undefined,
  };
}

export default async function PuzzlesPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);
  const solution = firstParam(params.solution);
  const sort = parseShopSort(firstParam(params.sort));
  const per = firstParam(params.per) === "48" ? 48 : 24;
  const [{ pages, page, categories, cards, total, showcase }, settings] = await Promise.all([
    loadShop(q, category, solution, sort, per, parsePage(params.page)),
    getSettings(),
  ]);
  const query = {
    q,
    category,
    solution,
    sort: sort === "featured" ? undefined : sort,
    per: per === 48 ? "48" : undefined,
  };
  const shippingNote = freeShippingQualifier(settings);

  return (
    <PageShell>
      <section className="relative isolate overflow-hidden rounded-3xl border border-[#d4af37]/25 bg-[radial-gradient(ellipse_at_78%_45%,rgba(201,162,39,0.16),transparent_58%),linear-gradient(180deg,#0d0b08,#070605)] shadow-[0_30px_80px_-50px_rgba(201,162,39,0.35)]">
        <div className="grid items-center gap-5 px-4 py-5 sm:px-8 sm:py-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-6 lg:px-10 lg:py-10">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e4c65a] sm:text-[11px] sm:tracking-[0.24em]">
              A3 Premium Collection <span aria-hidden="true" className="h-px w-6 bg-[#e4c65a]/70" />
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-syne)] text-[1.6rem] font-bold leading-[1.1] text-white sm:mt-3 sm:text-[2.6rem] lg:text-[3rem]">
              Explore Premium
              <span className="text-[#e4c65a] sm:block"> IQ Puzzles</span>
            </h1>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#d7cfc2] sm:mt-3 sm:text-[0.95rem]">
              Challenge your mind with handcrafted wooden puzzles.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5 sm:mt-5 sm:gap-x-6 sm:gap-y-3">
              <BannerPerk title="Free Shipping" note={shippingNote} icon={<TruckIcon />} />
              <BannerPerk title="Secure Payment" note="100% Safe" icon={<ShieldIcon />} />
              <BannerPerk title="Jaipur Studio" note="Ships across India" icon={<PinIcon />} className="max-sm:hidden" />
            </ul>
            <a
              href="#catalog"
              className="mt-6 hidden items-center gap-2 rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-6 py-3 text-sm font-semibold text-[#1a1408] shadow-[0_10px_28px_-12px_rgba(228,198,90,0.7)] transition hover:brightness-110 sm:inline-flex"
            >
              Shop Now <span aria-hidden="true">→</span>
            </a>
          </div>

          {showcase.length ? (
            <div aria-hidden="true" className="relative mx-auto hidden h-64 w-full max-w-md sm:block lg:h-72">
              <div className="absolute left-1/2 top-1 h-52 w-52 -translate-x-1/2 rounded-full border-2 border-[#e4c65a]/55 border-b-transparent shadow-[0_0_40px_-6px_rgba(228,198,90,0.45)] sm:h-72 sm:w-72" />
              <div className="absolute inset-x-2 bottom-1 h-10 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.85),transparent_70%)]" />
              {showcase.map((src, index) => (
                <div
                  key={src}
                  className={cn(
                    "absolute bottom-4 aspect-square sm:bottom-6 overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-[#ffffff] shadow-[0_24px_40px_-18px_rgba(0,0,0,0.9)]",
                    showcaseSlots[showcase.length - 1][index],
                  )}
                >
                  <Cover src={src} alt="" quality={70} sizes="200px" />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div id="catalog" className="mt-6 scroll-mt-24 rounded-2xl border border-[#d4af37]/20 bg-[#0d0b08] sm:mt-8">
        <nav aria-label="Categories" className="flex min-w-0 gap-2 overflow-x-auto p-3 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:p-4 [&::-webkit-scrollbar]:hidden">
          <Link
            href={withQuery("/puzzles", { ...query, category: undefined }, 1)}
            aria-current={!category ? "page" : undefined}
            className={cn(shopChipClass, !category ? shopChipActiveClass : shopChipIdleClass)}
          >
            <CategoryIcon slug="" />
            All Puzzles
          </Link>
          {categories.map((item) => (
            <Link
              key={item.slug}
              href={withQuery("/puzzles", { ...query, category: item.slug }, 1)}
              aria-current={category === item.slug ? "page" : undefined}
              className={cn(shopChipClass, category === item.slug ? shopChipActiveClass : shopChipIdleClass)}
            >
              <CategoryIcon slug={item.slug} />
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 border-t border-[#d4af37]/15 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-4">
          <p className="col-start-1 row-start-2 min-w-0 text-sm text-[#b7aea0] sm:row-start-1" aria-live="polite">
            Showing <span className="font-semibold text-[#f3eee4]">{total}</span> puzzle{total === 1 ? "" : "s"}
            {q ? (
              <>
                {" "}for <span className="font-semibold text-[#f3eee4]">“{q}”</span>
              </>
            ) : null}
            {category ? (
              <>
                {" "}in <span className="font-semibold text-[#f3eee4]">{categories.find((item) => item.slug === category)?.name ?? category}</span>
              </>
            ) : null}
            {q || category ? (
              <Link href="/puzzles" className="ml-2 text-xs font-medium text-[#e4c65a] underline-offset-4 hover:underline">
                Clear filters
              </Link>
            ) : null}
          </p>
          <Suspense fallback={<div className="col-span-2 row-start-1 h-10 sm:col-span-2 sm:col-start-2 sm:w-[23rem]" />}>
            <ShopControls q={q} sort={sort} />
          </Suspense>
        </div>
      </div>

      {cards.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 min-[400px]:gap-3 sm:mt-6 sm:gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
          {cards.map((item) => (
            <li key={item.id} className="h-full min-w-0">
              <ProductCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyNote href="/puzzles" action="Clear filters">
            No puzzles match these filters. Try another category or clear search.
          </EmptyNote>
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={(next) => withQuery("/puzzles", query, next)} />
    </PageShell>
  );
}

const loadShop = unstable_cache(
  async (q: string, category: string, solution: string, sort: ShopSort, per: number, requestedPage: number) => {
    const where = puzzleWhere({ q, category, solution });
    const [total, categories, showcasePuzzles] = await Promise.all([
      prisma.puzzle.count({ where }),
      prisma.category.findMany({
        where: { active: true, OR: [{ parentId: null }, { puzzles: { some: { published: true } } }] },
        orderBy: [{ featured: "desc" }, { name: "asc" }],
        select: { name: true, slug: true },
      }),
      prisma.puzzle.findMany({
        where: { published: true, images: { some: {} } },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 3,
        select: { images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } },
      }),
    ]);
    const pages = pageCount(total, per);
    const page = Math.min(requestedPage, pages);
    const puzzles = await prisma.puzzle.findMany({
      where,
      include: puzzleCardInclude,
      orderBy: shopOrderBy[sort],
      skip: (page - 1) * per,
      take: per,
    });
    return {
      pages,
      page,
      total,
      categories,
      showcase: showcasePuzzles.map((puzzle) => puzzle.images[0]?.imageUrl).filter((src): src is string => Boolean(src)),
      cards: puzzles.map(puzzleCard),
    };
  },
  ["puzzle-shop-v3"],
  { revalidate: 60, tags: ["home"] },
);

const shopOrderBy: Record<ShopSort, Prisma.PuzzleOrderByWithRelationInput[]> = {
  featured: [{ featured: "desc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
  "price-asc": [{ priceCents: "asc" }, { name: "asc" }],
  "price-desc": [{ priceCents: "desc" }, { name: "asc" }],
  name: [{ name: "asc" }],
};

const showcaseSlots = [
  ["left-1/2 w-32 -translate-x-1/2 sm:w-48"],
  ["left-[12%] w-28 -rotate-6 sm:w-44", "right-[12%] w-28 rotate-6 sm:w-44"],
  [
    "left-[4%] w-24 -rotate-[8deg] sm:left-[2%] sm:w-36",
    "left-1/2 z-10 w-32 -translate-x-1/2 sm:bottom-8 sm:w-44",
    "right-[4%] w-24 rotate-[8deg] sm:right-[2%] sm:w-36",
  ],
];

const shopChipClass =
  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60";
const shopChipIdleClass = "border-[#d4af37]/30 bg-[#12100c] text-[#e8e2d6] hover:border-[#d4af37]/60 hover:text-[#e8d48a]";
const shopChipActiveClass = "border-transparent bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]";

function BannerPerk({ title, note, icon, className }: { title: string; note: string; icon: ReactNode; className?: string }) {
  return (
    <li className={cn("flex items-center gap-2.5", className)}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#d4af37]/45 text-[#e4c65a]">{icon}</span>
      <span className="text-xs leading-tight text-[#d7cfc2]">
        <span className="block font-semibold text-[#f3eee4]">{title}</span>
        {note}
      </span>
    </li>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

function CategoryIcon({ slug }: { slug: string }) {
  const common = { viewBox: "0 0 24 24", className: "h-4 w-4", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true } as const;
  if (!slug) {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
      </svg>
    );
  }
  if (slug.includes("mechanical") || slug.includes("wheel")) {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
      </svg>
    );
  }
  if (slug.includes("sliding") || slug.includes("board")) {
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
        <path d="M3.5 12h17M12 3.5v8.5M8 12v8.5" />
      </svg>
    );
  }
  if (slug.includes("expert") || slug.includes("challenge")) {
    return (
      <svg {...common}>
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    </svg>
  );
}
