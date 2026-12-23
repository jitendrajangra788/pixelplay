import { ImageResponse } from "next/og";
import { Poster, POSTER_SIZE, posterCover, posterOptions, posterLogo } from "@/lib/og-poster";

export const alt = "A3 IQ Puzzle — premium wooden IQ puzzles and brain teasers";
export const size = POSTER_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const [logo, cover] = await Promise.all([posterLogo(), posterCover("/brand/home-hero-bg.jpg")]);
  return new ImageResponse(
    (
      <Poster
        kicker="Made in Jaipur"
        title="Premium wooden IQ puzzles"
        subtitle="Brain teasers for every age · Shipped across India"
        badge="Shop puzzles →"
        cover={cover}
        logo={logo}
      />
    ),
    await posterOptions(),
  );
}
