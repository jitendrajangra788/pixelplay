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

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm text-[#5d6b88]">
        <Link href="/puzzles" className="hover:text-[#5125D5]">Puzzles</Link>
        <span className="px-2">/</span>
        <Link href={`/categories/${puzzle.category.slug}`} className="hover:text-[#5125D5]">{puzzle.category.name}</Link>
      </p>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
        <PuzzleGallery images={puzzle.images} name={puzzle.name} />
        <div>
          <p className="text-sm font-semibold text-[#5125D5]">{puzzle.category.name}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#172044]">{puzzle.name}</h1>
          <div className="mt-3"><Stars value={summary.rating} count={summary.reviewCount} /></div>
          <p className="mt-4 font-display text-3xl font-semibold text-[#172044]">{puzzle.priceCents ? formatMoney(puzzle.priceCents) : "Price not set"}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl border border-[#e7e9f2] bg-white p-3">
              <dt className="text-[#6b7694]">Difficulty</dt>
              <dd className="mt-1 font-semibold text-[#172044]">{puzzle.difficulty ? `${puzzle.difficulty} / 10` : "Not set"}</dd>
            </div>
            <div className="rounded-2xl border border-[#e7e9f2] bg-white p-3">
              <dt className="text-[#6b7694]">Solving time</dt>
              <dd className="mt-1 font-semibold text-[#172044]">{puzzle.solveMinutes ? `${puzzle.solveMinutes} min` : "Not set"}</dd>
            </div>
          </dl>
          <h2 className="mt-6 text-sm font-semibold text-[#172044]">Description</h2>
          <p className="mt-2 leading-7 text-[#5d6b88]">{puzzle.description}</p>
          <p className="mt-3 text-sm font-medium text-[#172044]">{puzzle.solution?.published ? "A solution is available." : "No solution has been published yet."}</p>
          <ShopActions id={puzzle.id} kind="puzzle" title={puzzle.name} />
          <Link href={`/puzzles/${puzzle.slug}/solution`} className="mt-4 inline-flex rounded-full border border-[#e4e7f2] bg-white px-5 py-2.5 text-sm font-semibold text-[#172044]">
            {puzzle.solution?.published ? "Get solution" : "Check solution"}
          </Link>
        </div>
      </div>
      {related.length ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#172044]">Related puzzles</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {related.map((item) => {
              const rating = ratingOf(item.reviews);
              return (
                <li key={item.id}>
                  <Link href={`/puzzles/${item.slug}`} className="block rounded-2xl border border-[#e7e9f2] bg-white p-3">
                    <span className="relative block aspect-square overflow-hidden rounded-xl bg-[#f4f5fa]">
                      <Cover src={item.images[0]?.imageUrl} alt="" sizes="25vw" />
                    </span>
                    <span className="mt-2 block text-sm font-semibold text-[#172044]">{item.name}</span>
                    {item.priceCents ? <span className="mt-1 block text-sm text-[#172044]">{formatMoney(item.priceCents)}</span> : null}
                    <div className="mt-1"><Stars value={rating.rating} count={rating.reviewCount} /></div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <section className="mt-14 max-w-3xl">
        <h2 className="font-display text-2xl font-semibold text-[#172044]">Ratings</h2>
        <ReviewForm
          puzzleId={puzzle.id}
          returnPath={`/puzzles/${puzzle.slug}`}
          signedIn={Boolean(account)}
          current={mine ? { rating: mine.rating, body: mine.body } : undefined}
        />
        {puzzle.reviews.length ? (
          <ul className="mt-6 space-y-3">
            {puzzle.reviews.map((review) => (
              <li key={review.id} className="rounded-2xl border border-[#e7e9f2] bg-white p-4">
                <Stars value={review.rating} compact />
                <p className="mt-2 text-sm font-semibold text-[#172044]">{review.user.name || "Customer"}</p>
                {review.body ? <p className="mt-1 text-sm leading-6 text-[#5d6b88]">{review.body}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-[#5d6b88]">No ratings yet. Be the first to rate this puzzle.</p>
        )}
      </section>
    </div>
  );
}
