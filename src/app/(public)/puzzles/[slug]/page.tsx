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
  const detailBlocks = [
    { title: "Specifications", body: puzzle.specsText },
    { title: "Features", body: puzzle.featuresText },
    { title: "Benefits", body: puzzle.benefitsText },
    { title: "Warranty", body: puzzle.warrantyText },
  ].filter((block) => block.body.trim());

  return (
    <div className="bg-[linear-gradient(180deg,#ffffff_0%,#fafaf8_42%,#ffffff_100%)]">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 sm:text-sm">
          <Link href="/puzzles" className="transition hover:text-black">
            Shop
          </Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/categories/${puzzle.category.slug}`} className="transition hover:text-black">
            {puzzle.category.name}
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="min-w-0 break-words text-neutral-800">{puzzle.name}</span>
        </nav>

        <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <PuzzleGallery images={puzzle.images} name={puzzle.name} />
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/categories/${puzzle.category.slug}`}
                className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320] transition hover:text-[#14110e]"
              >
                {puzzle.category.name}
              </Link>
              <span className="text-neutral-300">·</span>
              {available ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  In stock
                </span>
              ) : (
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-100">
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

                  <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_12px_40px_-28px_rgba(20,17,14,0.45)] sm:p-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Price</p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-3">
                          <p className="text-3xl font-semibold tracking-tight text-[#14110e] sm:text-[2.1rem]">
                            {puzzle.priceCents ? formatMoney(puzzle.priceCents) : "Price not set"}
                          </p>
                          {puzzle.compareAtCents > puzzle.priceCents ? (
                            <p className="text-base text-neutral-400 line-through">{formatMoney(puzzle.compareAtCents)}</p>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">Inclusive of taxes · Free shipping over ₹4,200</p>
                      </div>
                      {puzzle.brand || puzzle.sku ? (
                        <p className="text-xs text-neutral-500">
                          {[puzzle.brand, puzzle.sku ? `SKU ${puzzle.sku}` : ""].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>

                    {puzzle.difficulty || puzzle.solveMinutes ? (
                      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
                        {puzzle.difficulty ? (
                          <div className="rounded-xl bg-[#fafaf8] px-3 py-3 ring-1 ring-neutral-200/80">
                            <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Difficulty</dt>
                            <dd className="mt-1 text-base font-semibold text-[#14110e]">{puzzle.difficulty} / 10</dd>
                          </div>
                        ) : null}
                        {puzzle.solveMinutes ? (
                          <div className="rounded-xl bg-[#fafaf8] px-3 py-3 ring-1 ring-neutral-200/80">
                            <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Solve time</dt>
                            <dd className="mt-1 text-base font-semibold text-[#14110e]">{puzzle.solveMinutes} min</dd>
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
                      className="mt-4 inline-flex text-sm font-semibold text-[#14110e] underline decoration-[#c9a227]/60 underline-offset-4 hover:decoration-[#c9a227]"
                    >
                      Get written solution →
                    </Link>
                  ) : (
                    <p className="mt-4 text-sm text-neutral-500">Solution guide coming soon.</p>
                  )}
                </>
              }
            />

            {detailBlocks.length ? (
              <div className="mt-2 divide-y divide-neutral-200 border-b border-neutral-200">
                {detailBlocks.map((block) => (
                  <details key={block.title} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#14110e]">
                      <span>{block.title}</span>
                      <span className="text-lg text-neutral-400 transition group-open:rotate-45">+</span>
                    </summary>
                    <p className="pb-5 whitespace-pre-line text-[0.95rem] leading-7 text-neutral-700">{block.body}</p>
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
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#14110e]">
                  Related puzzles
                </h2>
              </div>
              <Link
                href={`/categories/${puzzle.category.slug}`}
                className="text-sm font-medium text-neutral-500 transition hover:text-black"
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
                      className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_22px_50px_-34px_rgba(20,17,14,0.55)]"
                    >
                      <span className="relative block aspect-square overflow-hidden bg-[#f7f7f5] p-3">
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
                        <span className="block text-sm font-semibold text-[#14110e]">{item.name}</span>
                        {item.priceCents ? (
                          <span className="mt-1 block text-sm font-medium text-neutral-700">{formatMoney(item.priceCents)}</span>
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
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#14110e]">
            Customer ratings
          </h2>
          <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_16px_40px_-32px_rgba(20,17,14,0.4)] sm:p-6">
            <ReviewForm
              puzzleId={puzzle.id}
              returnPath={`/puzzles/${puzzle.slug}`}
              signedIn={Boolean(account)}
              current={mine ? { rating: mine.rating, body: mine.body } : undefined}
            />
            {puzzle.reviews.length ? (
              <ul className="mt-6 space-y-3 border-t border-neutral-100 pt-6">
                {puzzle.reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl border border-neutral-200 bg-[#fafaf8] p-4">
                    <Stars value={review.rating} compact />
                    <p className="mt-2 text-sm font-semibold text-[#14110e]">{review.user.name || "Customer"}</p>
                    {review.body ? <p className="mt-1 text-sm leading-6 text-neutral-600">{review.body}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-neutral-500">Be the first to review this puzzle.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
