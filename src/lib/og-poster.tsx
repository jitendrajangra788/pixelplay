import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const POSTER_SIZE = { width: 1200, height: 630 };

const LOGO_FILE = path.join(process.cwd(), "public", "brand", "a3-iq-puzzles.webp");
const LOGO_CROP = { left: 120, top: 105, width: 520, height: 520 };

const SYNE_FILE = path.join(process.cwd(), "src", "assets", "fonts", "Syne-Bold.woff");

let logoPromise: Promise<string | null> | null = null;
let fontPromise: Promise<Buffer | null> | null = null;

/** ImageResponse options with the Syne heading font (falls back to the default font). */
export async function posterOptions() {
  fontPromise ??= readFile(SYNE_FILE).catch(() => null);
  const syne = await fontPromise;
  return {
    ...POSTER_SIZE,
    fonts: syne ? [{ name: "Syne", data: syne, weight: 700 as const, style: "normal" as const }] : undefined,
  };
}

/** Circular A3 badge (PNG data URI); satori cannot decode webp. */
export function posterLogo() {
  logoPromise ??= sharp(LOGO_FILE)
    .extract(LOGO_CROP)
    .resize(240, 240)
    .png()
    .toBuffer()
    .then((buf) => `data:image/png;base64,${buf.toString("base64")}`)
    .catch(() => null);
  return logoPromise;
}

async function readMedia(src: string) {
  if (/^https?:\/\//i.test(src)) {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  const publicDir = path.join(process.cwd(), "public");
  const file = path.normalize(path.join(publicDir, src.split("?")[0]));
  if (!file.startsWith(publicDir + path.sep)) return null;
  return readFile(file);
}

/** Cover photo resized to the poster and re-encoded as JPEG (data URI). `contain` letterboxes on black. */
export async function posterCover(src?: string | null, fit: "cover" | "contain" = "cover") {
  if (!src) return null;
  try {
    const input = await readMedia(src);
    if (!input) return null;
    const buf = await sharp(input)
      .resize(POSTER_SIZE.width, POSTER_SIZE.height, { fit, background: "#070707" })
      .flatten({ background: "#070707" })
      .jpeg({ quality: 80 })
      .toBuffer();
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

type PosterProps = {
  kicker: string;
  title: string;
  subtitle?: string;
  badge?: string;
  cover?: string | null;
  logo?: string | null;
};

const GOLD = "#D4AF37";

export function Poster({ kicker, title, subtitle, badge, cover, logo }: PosterProps) {
  const titleSize = title.length > 70 ? 50 : title.length > 42 ? 60 : 72;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "radial-gradient(circle at 85% 15%, #3a2c0c 0%, #0b0a08 55%, #070707 100%)",
        color: "#F5F3EB",
        fontFamily: "sans-serif",
      }}
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" width={POSTER_SIZE.width} height={POSTER_SIZE.height} style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }} />
      ) : null}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          background: cover
            ? "linear-gradient(90deg, rgba(7,7,7,0.94) 0%, rgba(7,7,7,0.82) 48%, rgba(7,7,7,0.25) 100%)"
            : "transparent",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 22,
          right: 22,
          bottom: 22,
          display: "flex",
          border: `2px solid rgba(212,175,55,0.55)`,
          borderRadius: 28,
        }}
      />

      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "58px 68px", width: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={92} height={92} style={{ borderRadius: 46, border: `3px solid ${GOLD}` }} />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Syne", fontSize: 30, fontWeight: 700, letterSpacing: 1 }}>A3 IQ Puzzle</div>
            <div style={{ display: "flex", fontSize: 18, letterSpacing: 5, color: GOLD, textTransform: "uppercase", marginTop: 4 }}>
              Challenge · Solve · Evolve
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: cover ? 760 : 1000 }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#1a1408",
              background: GOLD,
              padding: "8px 18px",
              borderRadius: 999,
            }}
          >
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 22, fontFamily: "Syne", fontSize: titleSize, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          {subtitle ? (
            <div style={{ display: "flex", marginTop: 18, fontSize: 26, lineHeight: 1.35, color: "#d7cfc2" }}>{subtitle}</div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 3, color: "#e8d48a" }}>a3iqpuzzle.com</div>
          {badge ? (
            <div
              style={{
                display: "flex",
                fontSize: 28,
                fontWeight: 700,
                color: "#1a1408",
                background: "linear-gradient(180deg, #f0d56a, #b8902a)",
                padding: "10px 24px",
                borderRadius: 999,
              }}
            >
              {badge}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Full-bleed artwork (already a designed poster) with a small brand badge in the corner. */
export function BrandedArtwork({ art, logo }: { art: string; logo?: string | null }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#070707" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" width={POSTER_SIZE.width} height={POSTER_SIZE.height} />
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt=""
          width={60}
          height={60}
          style={{ position: "absolute", right: 48, bottom: 44, borderRadius: 30, border: `2px solid ${GOLD}`, boxShadow: "0 6px 20px rgba(0,0,0,0.6)" }}
        />
      ) : null}
    </div>
  );
}

export function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}
