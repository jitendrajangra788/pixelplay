import { ImageResponse } from "next/og";

export const alt = "A3 IQ Puzzle — premium wooden IQ puzzles and brain teasers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "radial-gradient(circle at 80% 20%, #3a2c0c 0%, #0b0a08 55%, #070707 100%)",
          color: "#f3eee4",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#c9a227", textTransform: "uppercase" }}>
          a3iqpuzzle.com
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 92, fontWeight: 700, lineHeight: 1.05 }}>A3 IQ Puzzle</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: "#d7cfc2", maxWidth: 900 }}>
          Premium wooden IQ puzzles &amp; brain teasers — made for every generation.
        </div>
        <div style={{ display: "flex", marginTop: 48, gap: 20, fontSize: 26, color: "#e8d48a" }}>
          <span>Builds focus</span>
          <span>·</span>
          <span>Step-by-step solutions</span>
          <span>·</span>
          <span>Shipped across India</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
