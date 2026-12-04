import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PuzzleGallery } from "@/components/site/puzzle-gallery";
import { ReviewForm } from "@/components/site/review-form";
import { ShopActions } from "@/components/site/shop-actions";
import { Stars } from "@/components/site/stars";
import { Cover } from "@/components/site/cover";
import { getAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { excerpt, formatMoney, ratingOf } from "@/lib/utils";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({ where: { slug } });
  if (!puzzle || !puzzle.published) return { title: "Puzzle" };
  return {
    title: puzzle.seoTitle || puzzle.name,
    description: puzzle.seoDescription || excerpt(puzzle.description),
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
  const account = await getAccount();
  const summary = ratingOf(puzzle.reviews);
  const mine = account ? puzzle.reviews.find((review) => review.user.id === account.id) : undefined;
  const related = await prisma.puzzle.findMany({
    where: { published: true, categoryId: puzzle.categoryId, id: { not: puzzle.id }, category: { active: true } },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, category: true, reviews: { select: { rating: true } } },
    orderBy: { createdAt: "desc" },
    take: 4,
  });
  const categories = await prisma.category.findMany({
    where: { active: true, puzzles: { some: { published: true } } },
    orderBy: { name: "asc" },
    select: { name: true, slug: true },
    take: 12,
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <nav className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 sm:text-sm">
        <Link href="/puzzles" className="transition hover:text-black">
          Shop
        </Link>
        <span>/</span>
        <Link href={`/categories/${puzzle.category.slug}`} className="transition hover:text-black">
          {puzzle.category.name}
        </Link>
        <span>/</span>
        <span className="min-w-0 break-words text-neutral-800">{puzzle.name}</span>
      </nav>

      <div className="mt-6 grid items-start gap-8 sm:mt-8 sm:gap-10 lg:grid-cols-2">
        <PuzzleGallery images={puzzle.images} name={puzzle.name} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">{puzzle.category.name}</p>
          <h1 className="mt-3 text-[1.85rem] font-semibold tracking-tight text-black sm:text-[2.75rem]">{puzzle.name}</h1>
          <div className="mt-3">
            <Stars value={summary.rating} count={summary.reviewCount} />
          </div>
          <p className="mt-5 text-3xl font-semibold tracking-tight text-black">
            {puzzle.priceCents ? formatMoney(puzzle.priceCents) : "Price not set"}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
              <dt className="text-neutral-500">Difficulty</dt>
              <dd className="mt-1 text-base font-semibold text-black">
                {puzzle.difficulty ? `${puzzle.difficulty} / 10` : "Not set"}
              </dd>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
              <dt className="text-neutral-500">Solving time</dt>
              <dd className="mt-1 text-base font-semibold text-black">
                {puzzle.solveMinutes ? `${puzzle.solveMinutes} min` : "Not set"}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-black">Description</h2>
            <p className="mt-2 leading-7 text-neutral-600">{puzzle.description}</p>
            <p className="mt-3 text-sm font-medium text-neutral-800">
              {puzzle.solution?.published ? "A written solution is available after purchase path." : "No solution has been published yet."}
            </p>
          </div>

          <ShopActions id={puzzle.id} kind="puzzle" title={puzzle.name} priced={puzzle.priceCents > 0} />

          <Link
            href={`/puzzles/${puzzle.slug}/solution`}
            className="mt-4 inline-flex rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:border-black"
          >
            {puzzle.solution?.published ? "Get solution" : "Check solution"}
          </Link>

          {categories.length ? (
            <div className="mt-8 border-t border-neutral-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Browse categories</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {categories.map((category) => (
                  <Link
                    key={category.slug}
                    href={`/categories/${category.slug}`}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      category.slug === puzzle.category.slug
                        ? "border-black bg-black text-[#fff]"
                        : "border-neutral-300 bg-white text-neutral-700 hover:border-black hover:text-black"
                    }`}
                  >
                    {category.name}
                  </Link>
                ))}
                <Link href="/categories" className="rounded-full border border-dashed border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-500 hover:border-black hover:text-black">
                  Manage browse →
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section className="mt-16">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight text-black">Related puzzles</h2>
            <Link href={`/categories/${puzzle.category.slug}`} className="text-sm font-medium text-neutral-500 hover:text-black">
              More in {puzzle.category.name} →
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => {
              const rating = ratingOf(item.reviews);
              return (
                <li key={item.id}>
                  <Link href={`/puzzles/${item.slug}`} className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-30px_rgba(0,0,0,0.35)]">
                    <span className="relative block aspect-square overflow-hidden bg-neutral-100">
                      <Cover src={item.images[0]?.imageUrl} alt="" sizes="25vw" className="transition duration-500 group-hover:scale-105" />
                    </span>
                    <span className="block p-3">
                      <span className="block text-sm font-semibold text-black">{item.name}</span>
                      {item.priceCents ? <span className="mt-1 block text-sm text-neutral-700">{formatMoney(item.priceCents)}</span> : null}
                      <span className="mt-1 block">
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

      <section className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight text-black">Ratings</h2>
        <ReviewForm
          puzzleId={puzzle.id}
          returnPath={`/puzzles/${puzzle.slug}`}
          signedIn={Boolean(account)}
          current={mine ? { rating: mine.rating, body: mine.body } : undefined}
        />
        {puzzle.reviews.length ? (
          <ul className="mt-6 space-y-3">
            {puzzle.reviews.map((review) => (
              <li key={review.id} className="rounded-2xl border border-neutral-200 bg-white p-4">
                <Stars value={review.rating} compact />
                <p className="mt-2 text-sm font-semibold text-black">{review.user.name || "Customer"}</p>
                {review.body ? <p className="mt-1 text-sm leading-6 text-neutral-600">{review.body}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-neutral-500">No ratings yet. Be the first to rate this puzzle.</p>
        )}
      </section>
    </div>
  );
}
