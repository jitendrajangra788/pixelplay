import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "A3 IQ Puzzle — Wooden IQ Puzzles",
    short_name: "A3 IQ Puzzle",
    description: "Premium wooden IQ puzzles and brain teasers with step-by-step solutions.",
    start_url: "/",
    display: "standalone",
    background_color: "#070707",
    theme_color: "#070707",
    lang: "en-IN",
    categories: ["shopping", "games", "education"],
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
    ],
  };
}
