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
import { discountPercent, ratingOf } from "@/lib/utils";
import { parseVideo } from "@/lib/video";
import { getSettings } from "@/lib/queries";
import { whatsappLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/site/whatsapp-float";
import { absoluteUrl, jsonLdHtml, oneYearFromToday, plainText, rupees } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

type Props = SlugProps;

function RatingStars({ value, size = "md" }: { value: number; size?: "sm" | "md" }) {
  const rounded = Math.round(value);
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 24 24" className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true">
          <path
            d="M12 2.8l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.14 6.38 20.1l1.07-6.27L2.9 9.4l6.3-.9L12 2.8Z"
            fill={star <= rounded ? "#D4AF37" : "none"}
            stroke={star <= rounded ? "#D4AF37" : "#5a5245"}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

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
  const ratingBars = [5, 4, 3, 2, 1].map((star) => {
    const count = puzzle.reviews.filter((review) => review.rating === star).length;
    return { star, count, percent: summary.reviewCount ? Math.round((count / summary.reviewCount) * 100) : 0 };
  });
  const [account, related, faqs, settings] = await Promise.all([
    getAccountSession(),
    prisma.puzzle.findMany({
      where: { published: true, categoryId: puzzle.categoryId, id: { not: puzzle.id }, category: { active: true } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, category: true, reviews: { select: { rating: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.faq.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 6 }),
    getSettings(),
  ]);
  const askOnWhatsApp = whatsappLink(settings.whatsappNumber, `Hi A3 IQ Puzzle! I have a question about ${puzzle.name}.`);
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
          <span className="text-[#8a8276]">/</span>
          <Link href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`} className="transition hover:text-[#e8d48a]">
            {puzzle.category.name}
          </Link>
          <span className="text-[#8a8276]">/</span>
          <span className="min-w-0 break-words text-[#d7cfc2]">{puzzle.name}</span>
        </nav>

        <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <PuzzleGallery
              images={puzzle.images}
              name={puzzle.name}
              video={productVideo}
              puzzleId={puzzle.id}
              discount={discountPercent(puzzle.priceCents, puzzle.compareAtCents)}
              share={{ url: pageUrl, image: puzzle.images[0] ? absoluteUrl(puzzle.images[0].imageUrl) : undefined }}
            />
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/puzzles?category=${encodeURIComponent(puzzle.category.slug)}`}
                className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320] transition hover:text-[#e8d48a]"
              >
                {puzzle.category.name}
              </Link>
              <span className="text-[#8a8276]">·</span>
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
                      priceCents={puzzle.priceCents}
                      compareAtCents={puzzle.compareAtCents}
                    />

                    {!available && puzzle.priceCents > 0 ? (
                      <div className="mt-4 rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
                        <p className="mb-3 text-sm font-semibold text-[#f3eee4]">Sold out right now</p>
                        <RestockForm puzzleId={puzzle.id} defaultEmail={account?.email ?? ""} />
                      </div>
                    ) : null}                  </div>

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
                      <span className="text-lg text-[#8a8276] transition group-open:rotate-45">+</span>
                    </summary>
                    <p className="pb-5 whitespace-pre-line text-[0.95rem] leading-7 text-[#b7aea0]">{block.body}</p>
                  </details>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {faqs.length ? (
          <section id="faq" className="mt-16 scroll-mt-24 sm:mt-20">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-6">
              <div className="h-fit rounded-2xl border border-[#D4AF37]/20 bg-[#151515] p-5 sm:p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">FAQ</p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#f3eee4]">
                  Questions? We&apos;ve got answers
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#9a9080]">
                  Shipping, solutions, exchange and payment — everything you need before you order.
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  {askOnWhatsApp ? (
                    <a
                      href={askOnWhatsApp}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 text-sm font-semibold text-[#06260f] transition hover:brightness-110"
                    >
                      <WhatsAppIcon className="h-5 w-5" />
                      Ask about this puzzle
                    </a>
                  ) : null}
                  <Link
                    href="/faq"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D4AF37]/35 px-4 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#D4AF37]/10"
                  >
                    View all FAQs →
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-[#D4AF37]/15 overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#151515]">
                {faqs.map((faq, index) => (
                  <details key={faq.id} className="group" open={index === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#1b1a17] sm:px-6 [&::-webkit-details-marker]:hidden">
                      <h3 className="min-w-0 text-sm font-semibold text-[#f3eee4] [text-wrap:pretty] sm:text-[0.95rem]">{faq.question}</h3>
                      <span
                        aria-hidden="true"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D4AF37]/12 text-base text-[#D4AF37] transition duration-200 group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="whitespace-pre-line px-5 pb-5 text-sm leading-7 text-[#b7aea0] sm:px-6">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}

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

        <section id="reviews" className="mt-16 scroll-mt-24 sm:mt-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Reviews</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#f3eee4] sm:text-3xl">
            Customer ratings
          </h2>
          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-6">
            <div className="h-fit rounded-2xl border border-[#D4AF37]/20 bg-[#151515] p-5 sm:p-6">
              <div className="flex items-end gap-3">
                <span className="font-[family-name:var(--font-display)] text-5xl font-semibold leading-none text-[#f3eee4]">
                  {summary.reviewCount ? summary.rating.toFixed(1) : "0.0"}
                </span>
                <span className="pb-1 text-sm text-[#8a8276]">out of 5</span>
              </div>
              <div className="mt-3">
                <RatingStars value={summary.rating} />
              </div>
              <p className="mt-2 text-sm text-[#bdb7aa]">
                {summary.reviewCount
                  ? `Based on ${summary.reviewCount} ${summary.reviewCount === 1 ? "review" : "reviews"}`
                  : "No reviews yet"}
              </p>
              <ul className="mt-5 space-y-2">
                {ratingBars.map((bar) => (
                  <li key={bar.star} className="flex items-center gap-3 text-xs text-[#bdb7aa]">
                    <span className="w-9 shrink-0 tabular-nums">{bar.star} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#2a2722]">
                      <span className="block h-full rounded-full bg-[#D4AF37]" style={{ width: `${bar.percent}%` }} />
                    </span>
                    <span className="w-8 shrink-0 text-right tabular-nums text-[#8a8276]">{bar.count}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#151515] p-5 sm:p-6">
              <ReviewForm
                puzzleId={puzzle.id}
                returnPath={`/puzzles/${puzzle.slug}`}
                signedIn={Boolean(account)}
                current={mine ? { rating: mine.rating, body: mine.body, imageUrl: mine.imageUrl || undefined } : undefined}
              />
            </div>
          </div>

          {puzzle.reviews.length ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {puzzle.reviews.map((review) => {
                const name = review.user.name || "Customer";
                return (
                  <li key={review.id} className="rounded-2xl border border-[#D4AF37]/15 bg-[#151515] p-5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#D4AF37]/15 text-sm font-bold uppercase text-[#D4AF37]">
                        {name.trim().charAt(0) || "C"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#f3eee4]">{name}</p>
                        <p className="text-xs text-[#8a8276]">
                          {review.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <RatingStars value={review.rating} size="sm" />
                    </div>
                    {review.body ? <p className="mt-2 break-words text-sm leading-6 text-[#bdb7aa]">{review.body}</p> : null}
                    {review.imageUrl ? (
                      <a
                        href={review.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="relative mt-3 block h-24 w-24 overflow-hidden rounded-xl border border-[#D4AF37]/20"
                        aria-label={`Photo by ${name}`}
                      >
                        <Cover src={review.imageUrl} alt="" sizes="96px" />
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-6 rounded-2xl border border-dashed border-[#D4AF37]/25 px-5 py-6 text-center text-sm text-[#9a9080]">
              Be the first to review this puzzle.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
