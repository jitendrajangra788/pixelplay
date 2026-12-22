import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

function canonicalHost() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || "");
    return url.hostname.startsWith("www.") || url.hostname === "localhost" ? null : url;
  } catch {
    return null;
  }
}

const canonical = canonicalHost();

const nextConfig: NextConfig = {
  // Deploys build into a separate directory and swap it in, so the running
  // server never reads a half-built `.next`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // libheif-js ships a WASM bundle. Keeping these packages external lets the
  // HEIC decoder load that bundle from node_modules on Windows.
  serverExternalPackages: ["heic-convert", "heic-decode", "libheif-js"],
  // This site reads and writes PostgreSQL on every request. Cache Components
  // prerender a static shell and require Suspense around each database read,
  // which would serve stale promotion content after admin edits.
  cacheComponents: false,
  poweredByHeader: false,
  compress: true,
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
    serverActions: {
      // Multiple product photos + optional video in one publish.
      bodySizeLimit: "64mb",
    },
  },
  images: {
    // Dev: serve files as-is (sharp resize of every card image makes local feel dead).
    unoptimized: isDev,
    qualities: [65, 70, 75, 80],
    deviceSizes: isDev ? [640, 1080, 1920] : [640, 750, 828, 1080, 1200, 1600, 1920],
    imageSizes: isDev ? [64, 128, 256, 384] : [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "*.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/categories", destination: "/puzzles", permanent: true },
      { source: "/categories/:slug", destination: "/puzzles?category=:slug", permanent: true },
      { source: "/shipping-returns", destination: "/shipping", permanent: true },
      ...(canonical
        ? [
            {
              source: "/:path*",
              has: [{ type: "host" as const, value: `www.${canonical.hostname}` }],
              destination: `${canonical.origin}/:path*`,
              permanent: true,
            },
          ]
        : []),
    ];
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    {
      source: "/media/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
    {
      source: "/brand/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
