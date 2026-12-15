import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PuzzleGallery } from "@/components/site/puzzle-gallery";
import { PuzzleLocalizedContent } from "@/components/site/puzzle-locale";
import { ReviewForm } from "@/components/site/review-form";
import { ShopActions } from "@/components/site/shop-actions";
import { Stars } from "@/components/site/stars";
import { Cover } from "@/components/site/cover";
import { getAccountSession } from "@/lib/account";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { isInStock, stockLabel } from "@/lib/inventory";
import { formatMoney, ratingOf } from "@/lib/utils";
import { parseVideo } from "@/lib/video";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  if (!puzzle || !puzzle.published) return { title: "Puzzle" };
  const title = puzzle.name;
  const description = puzzle.shortDescription || puzzle.description;
  const image = puzzle.images[0]?.imageUrl;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: image ? [{ url: image, alt: puzzle.name }] : undefined,
    },
    twitter: {
      images: image ? [image] : undefined,
    },
  };
}

export default async function PuzzlePage({ params }: Props) {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      solution: { select: { published: true } },
      reviews: { orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true } } } },
    },
  });
  if (!puzzle || !puzzle.published || !puzzle.category.active) notFound();
  const summary = ratingOf(puzzle.reviews);
  const [account, related] = await Promise.all([
    getAccountSession(),
    prisma.puzzle.findMany({
      where: { published: true, categoryId: puzzle.categoryId, id: { not: puzzle.id }, category: { active: true } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, category: true, reviews: { select: { rating: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);
  const mine = account ? puzzle.reviews.find((review) => review.user.id === account.id) : undefined;
  const available = isInStock(puzzle);
  const productVideo = puzzle.productVideoUrl ? parseVideo(puzzle.productVideoUrl) : null;
  const detailBlocks = [
    { title: "Specifications", body: puzzle.specsText },
    { title: "Features", body: puzzle.featuresText },
    { title: "Benefits", body: puzzle.benefitsText },
    { title: "Warranty", body: puzzle.warrantyText },
  ].filter((block) => block.body.trim());

  return (
    <div>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-[#9a9080] sm:text-sm" aria-label="Breadcrumb">
          <Link href="/puzzles" className="transition hover:text-[#e8d48a]">
            Shop
          </Link>
          <span className="text-[#7d766a]">/</span>
          <Link href={`/categories/${puzzle.category.slug}`} className="transition hover:text-[#e8d48a]">
            {puzzle.category.name}
          </Link>
          <span className="text-[#7d766a]">/</span>
          <span className="min-w-0 break-words text-[#d7cfc2]">{puzzle.name}</span>
        </nav>

        <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <PuzzleGallery images={puzzle.images} name={puzzle.name} video={productVideo} />
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/categories/${puzzle.category.slug}`}
                className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320] transition hover:text-[#e8d48a]"
              >
                {puzzle.category.name}
              </Link>
              <span className="text-[#7d766a]">·</span>
              {available ? (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                  In stock
                </span>
              ) : (
                <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-300 ring-1 ring-rose-500/30">
                  Out of stock
                </span>
              )}
              {summary.reviewCount === 0 ? (
                <span className="rounded-full bg-[#c9a227]/12 px-2.5 py-1 text-[11px] font-semibold text-[#8f7320] ring-1 ring-[#c9a227]/25">
                  New
                </span>
              ) : null}
            </div>

            <PuzzleLocalizedContent
              nameEn={puzzle.name}
              nameHi={puzzle.nameHi}
              shortEn={puzzle.shortDescription}
              shortHi={puzzle.shortDescriptionHi}
              descriptionEn={puzzle.description}
              descriptionHi={puzzle.descriptionHi}
              instructionsEn={puzzle.instructionsText}
              instructionsHi={puzzle.instructionsTextHi}
              actions={
                <>
                  <div className="mt-3">
                    <Stars value={summary.rating} count={summary.reviewCount} />
                  </div>

                  <div className="mt-5 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-4 shadow-[0_12px_40px_-28px_rgba(201,162,39,0.12)] sm:p-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7d766a]">Price</p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-3">
                          <p className="text-3xl font-semibold tracking-tight text-[#f3eee4] sm:text-[2.1rem]">
                            {puzzle.priceCents ? formatMoney(puzzle.priceCents) : "Price not set"}
                          </p>
                          {puzzle.compareAtCents > puzzle.priceCents ? (
                            <p className="text-base text-[#7d766a] line-through">{formatMoney(puzzle.compareAtCents)}</p>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-[#9a9080]">Inclusive of taxes · Free shipping over ₹4,200</p>
                      </div>
                      {puzzle.brand || puzzle.sku ? (
                        <p className="text-xs text-[#9a9080]">
                          {[puzzle.brand, puzzle.sku ? `SKU ${puzzle.sku}` : ""].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>

                    {puzzle.difficulty || puzzle.solveMinutes ? (
                      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
                        {puzzle.difficulty ? (
                          <div className="rounded-xl bg-[#14110e] px-3 py-3 ring-1 ring-[#d4af37]/20">
                            <dt className="text-[11px] uppercase tracking-[0.14em] text-[#9a9080]">Difficulty</dt>
                            <dd className="mt-1 text-base font-semibold text-[#f3eee4]">{puzzle.difficulty} / 10</dd>
                          </div>
                        ) : null}
                        {puzzle.solveMinutes ? (
                          <div className="rounded-xl bg-[#14110e] px-3 py-3 ring-1 ring-[#d4af37]/20">
                            <dt className="text-[11px] uppercase tracking-[0.14em] text-[#9a9080]">Solve time</dt>
                            <dd className="mt-1 text-base font-semibold text-[#f3eee4]">{puzzle.solveMinutes} min</dd>
                          </div>
                        ) : null}
                      </dl>
                    ) : null}

                    <ShopActions
                      id={puzzle.id}
                      kind="puzzle"
                      title={puzzle.name}
                      priced={puzzle.priceCents > 0}
                      inStock={available}
                      stockNote={puzzle.trackInventory ? stockLabel(puzzle) : undefined}
                    />
                  </div>

                  {puzzle.solution?.published ? (
                    <Link
                      href={`/puzzles/${puzzle.slug}/solution`}
                      className="mt-4 inline-flex text-sm font-semibold text-[#e8d48a] underline decoration-[#c9a227]/60 underline-offset-4 hover:decoration-[#c9a227]"
                    >
                      Get written solution →
                    </Link>
                  ) : (
                    <p className="mt-4 text-sm text-[#9a9080]">Solution guide coming soon.</p>
                  )}
                </>
              }
            />

            {detailBlocks.length ? (
              <div className="mt-2 divide-y divide-[#d4af37]/15 border-b border-[#d4af37]/15">
                {detailBlocks.map((block) => (
                  <details key={block.title} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#f3eee4]">
                      <span>{block.title}</span>
                      <span className="text-lg text-[#7d766a] transition group-open:rotate-45">+</span>
                    </summary>
                    <p className="pb-5 whitespace-pre-line text-[0.95rem] leading-7 text-[#b7aea0]">{block.body}</p>
                  </details>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {related.length ? (
          <section className="mt-16 sm:mt-20">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320]">You may also like</p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#f3eee4]">
                  Related puzzles
                </h2>
              </div>
              <Link
                href={`/categories/${puzzle.category.slug}`}
                className="text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]"
              >
                View all →
              </Link>
            </div>
            <ul className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
              {related.map((item) => {
                const rating = ratingOf(item.reviews);
                return (
                  <li key={item.id}>
                    <Link
                      href={`/puzzles/${item.slug}`}
                      className="group block overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#12100c] transition duration-300 hover:-translate-y-1 hover:border-[#d4af37]/45 hover:shadow-[0_22px_50px_-34px_rgba(201,162,39,0.2)]"
                    >
                      <span className="relative block aspect-square overflow-hidden bg-[#1a1612] p-3">
                        <span className="relative block h-full w-full">
                          <Cover
                            src={item.images[0]?.imageUrl}
                            alt=""
                            fit="contain"
                            sizes="25vw"
                            className="transition duration-500 group-hover:scale-105"
                          />
                        </span>
                      </span>
                      <span className="block p-3.5">
                        <span className="block text-sm font-semibold text-[#f3eee4]">{item.name}</span>
                        {item.priceCents ? (
                          <span className="mt-1 block text-sm font-medium text-[#d7cfc2]">{formatMoney(item.priceCents)}</span>
                        ) : null}
                        <span className="mt-1.5 block">
                          <Stars value={rating.rating} count={rating.reviewCount} />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className="mt-16 max-w-3xl sm:mt-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320]">Reviews</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#f3eee4]">
            Customer ratings
          </h2>
          <div className="mt-6 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5 shadow-[0_16px_40px_-32px_rgba(201,162,39,0.12)] sm:p-6">
            <ReviewForm
              puzzleId={puzzle.id}
              returnPath={`/puzzles/${puzzle.slug}`}
              signedIn={Boolean(account)}
              current={mine ? { rating: mine.rating, body: mine.body } : undefined}
            />
            {puzzle.reviews.length ? (
              <ul className="mt-6 space-y-3 border-t border-[#d4af37]/15 pt-6">
                {puzzle.reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
                    <Stars value={review.rating} compact />
                    <p className="mt-2 text-sm font-semibold text-[#f3eee4]">{review.user.name || "Customer"}</p>
                    {review.body ? <p className="mt-1 text-sm leading-6 text-[#9a9080]">{review.body}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[#9a9080]">Be the first to review this puzzle.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
