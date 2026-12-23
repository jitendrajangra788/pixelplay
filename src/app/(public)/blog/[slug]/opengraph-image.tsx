import { ImageResponse } from "next/og";
import { prisma } from "@/lib/db";
import { isBlogLive } from "@/lib/content-visibility";
import { BrandedArtwork, clip, Poster, POSTER_SIZE, posterCover, posterLogo, posterOptions } from "@/lib/og-poster";

export const alt = "A3 IQ Puzzle journal story";
export const size = POSTER_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blog.findUnique({ where: { slug }, include: { category: { select: { name: true } } } });
  const live = post && isBlogLive(post) ? post : null;
  const [logo, art] = await Promise.all([posterLogo(), posterCover(live?.featuredImage, "contain")]);
  return new ImageResponse(
    art ? (
      <BrandedArtwork art={art} logo={logo} />
    ) : (
      <Poster
        kicker={live?.category.name ?? "Journal"}
        title={live ? clip(live.title, 90) : "Stories from the A3 IQ Puzzle studio"}
        subtitle={live ? clip(live.excerpt, 140) : undefined}
        badge="Read the story →"
        logo={logo}
      />
    ),
    await posterOptions(),
  );
}
