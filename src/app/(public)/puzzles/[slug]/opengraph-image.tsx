import { ImageResponse } from "next/og";
import { prisma } from "@/lib/db";
import { clip, Poster, POSTER_SIZE, posterCover, posterOptions, posterLogo } from "@/lib/og-poster";

export const alt = "A3 IQ Puzzle wooden brain teaser";
export const size = POSTER_SIZE;
export const contentType = "image/png";

function price(cents: number) {
  return `Rs. ${Math.round(cents / 100).toLocaleString("en-IN")}`;
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  const live = puzzle?.published ? puzzle : null;
  const [logo, cover] = await Promise.all([posterLogo(), posterCover(live?.images[0]?.imageUrl)]);

  return new ImageResponse(
    (
      <Poster
        kicker={live?.category.name ?? "Wooden IQ puzzle"}
        title={live ? clip(live.name, 70) : "Premium wooden IQ puzzles"}
        subtitle={live?.shortDescription ? clip(live.shortDescription, 120) : undefined}
        badge={live?.priceCents ? `${price(live.priceCents)} · Shop now` : "Shop now"}
        cover={cover}
        logo={logo}
      />
    ),
    await posterOptions(),
  );
}
