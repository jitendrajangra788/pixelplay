import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PuzzleGallery } from "@/components/site/puzzle-gallery";
import { PuzzleLocalizedContent } from "@/components/site/puzzle-locale";
import { RestockForm } from "@/components/site/restock-form";
import { ReviewForm } from "@/components/site/review-form";
import { ShopActions } from "@/components/site/shop-actions";
import { Stars } from "@/components/site/stars";
import { Cover } from "@/components/site/cover";
import { getAccountSession } from "@/lib/account";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { isInStock, stockLabel } from "@/lib/inventory";
import { PriceDisplay, PriceInline } from "@/components/site/price";
import { ratingOf } from "@/lib/utils";
import { parseVideo } from "@/lib/video";
import { absoluteUrl, jsonLdHtml, oneYearFromToday, plainText, rupees } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  if (!puzzle || !puzzle.published) return { title: "Puzzle", robots: { index: false } };
  const title = puzzle.seoTitle || puzzle.name;
  const description = plainText(puzzle.seoDescription || puzzle.shortDescription || puzzle.description, 160);
  const image = puzzle.images[0]?.imageUrl;
  const url = `/puzzles/${puzzle.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      images: image ? [{ url: image, alt: puzzle.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
    other: puzzle.priceCents
      ? { "product:price:amount": rupees(puzzle.priceCents), "product:price:currency": "INR" }
      : undefined,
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

  const pageUrl = absoluteUrl(`/puzzles/${puzzle.slug}`);
  const priceValidUntil = oneYearFromToday();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${pageUrl}#product`,
        name: puzzle.name,
        url: pageUrl,
        description: plainText(puzzle.shortDescription || puzzle.description, 5000),
        image: puzzle.images.map((image) => absoluteUrl(image.imageUrl)),
        sku: puzzle.sku || puzzle.slug,
        gtin: /^\d{8,14}$/.test(puzzle.barcode) ? puzzle.barcode : undefined,
        mpn: puzzle.sku || undefined,
        category: puzzle.category.name,
        brand: { "@type": "Brand", name: puzzle.brand || "A3 IQ Puzzle" },
        offers: puzzle.priceCents
          ? {
              "@type": "Offer",
              url: pageUrl,
              priceCurrency: "INR",
              price: rupees(puzzle.priceCents),
              priceValidUntil,
              itemCondition: "https://schema.org/NewCondition",
              availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
              seller: { "@id": `${siteUrl()}/#organization` },
              shippingDetails: {
                "@type": "OfferShippingDetails",
                shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
              },
            }
          : undefined,
        aggregateRating: summary.reviewCount
          ? { "@type": "AggregateRating", ratingValue: summary.rating, reviewCount: summary.reviewCount, bestRating: 5, worstRating: 1 }
          : undefined,
        review: puzzle.reviews.slice(0, 10).map((review) => ({
          "@type": "Review",
          reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
          author: { "@type": "Person", name: review.user.name || "Customer" },
          reviewBody: review.body || undefined,
          ...(review.imageUrl ? { image: absoluteUrl(review.imageUrl) } : {}),
          datePublished: review.createdAt.toISOString().slice(0, 10),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Shop", item: absoluteUrl("/puzzles") },
          {
            "@type": "ListItem",
            position: 3,
            name: puzzle.category.name,
            item: absoluteUrl(`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`),
          },
          { "@type": "ListItem", position: 4, name: puzzle.name, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(structuredData) }} />
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-[#9a9080] sm:text-sm" aria-label="Breadcrumb">
          <Link href="/puzzles" className="transition hover:text-[#e8d48a]">
            Shop
          </Link>
          <span className="text-[#7d766a]">/</span>
          <Link href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`} className="transition hover:text-[#e8d48a]">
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
                href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`}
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
                        {puzzle.priceCents ? (
                          <PriceDisplay
                            cents={puzzle.priceCents}
                            compareAtCents={puzzle.compareAtCents}
                            size="lg"
                          />
                        ) : (
                          <p className="text-lg text-[#9a9080]">Price not set</p>
                        )}
                        <p className="mt-2 text-xs text-[#9a9080]">Inclusive of all taxes · Free shipping over ₹4,200</p>
                      </div>
                      {puzzle.brand || puzzle.sku ? (
                        <p className="text-xs text-[#9a9080]">
                          {[puzzle.brand ? `Brand: ${puzzle.brand}` : "", puzzle.sku ? `SKU: ${puzzle.sku}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>

                    <ShopActions
                      id={puzzle.id}
                      kind="puzzle"
                      title={puzzle.name}
                      priced={puzzle.priceCents > 0}
                      inStock={available}
                      stockNote={puzzle.trackInventory ? stockLabel(puzzle) : undefined}
                    />

                    {!available && puzzle.priceCents > 0 ? (
                      <div className="mt-4 rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
                        <p className="mb-3 text-sm font-semibold text-[#f3eee4]">Sold out right now</p>
                        <RestockForm puzzleId={puzzle.id} defaultEmail={account?.email ?? ""} />
                      </div>
                    ) : null}
                  </div>

                  {puzzle.solution?.published ? (
                    <Link
                      href={`/puzzles/${puzzle.slug}/solution`}
                      className="mt-4 inline-flex text-sm font-semibold text-[#e8d48a] underline decoration-[#c9a227]/60 underline-offset-4 hover:decoration-[#c9a227]"
                    >
                      Get written solution →
                    </Link>
                  ) : puzzle.solution ? (
                    <p className="mt-4 text-sm text-[#9a9080]">Solution guide coming soon.</p>
                  ) : null}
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
                href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`}
                className="hidden text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a] sm:inline"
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
                      className="group block min-w-0 overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#12100c] transition duration-300 hover:-translate-y-1 hover:border-[#d4af37]/45 hover:shadow-[0_22px_50px_-34px_rgba(201,162,39,0.2)]"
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
                          <span className="mt-1 block text-[#d7cfc2]">
                            <PriceInline cents={item.priceCents} className="text-sm" />
                          </span>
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
            <Link
              href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`}
              className="mt-4 inline-flex text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a] sm:hidden"
            >
              View all →
            </Link>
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
              current={mine ? { rating: mine.rating, body: mine.body, imageUrl: mine.imageUrl || undefined } : undefined}
            />
            {puzzle.reviews.length ? (
              <ul className="mt-6 space-y-3 border-t border-[#d4af37]/15 pt-6">
                {puzzle.reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
                    <Stars value={review.rating} compact />
                    <p className="mt-2 text-sm font-semibold text-[#f3eee4]">{review.user.name || "Customer"}</p>
                    {review.body ? <p className="mt-1 text-sm leading-6 text-[#9a9080]">{review.body}</p> : null}
                    {review.imageUrl ? (
                      <a
                        href={review.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="relative mt-3 block h-28 w-28 overflow-hidden rounded-xl"
                        aria-label={`Photo by ${review.user.name || "customer"}`}
                      >
                        <Cover src={review.imageUrl} alt="" sizes="112px" />
                      </a>
                    ) : null}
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
