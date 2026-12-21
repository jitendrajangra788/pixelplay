import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

const PRIVATE_PATHS = ["/admin", "/admin/", "/api/", "/account", "/account/", "/cart", "/checkout", "/checkout/", "/wishlist", "/search"];

// Answer engines (ChatGPT, Claude, Perplexity, Gemini, Copilot) are allowed so the
// store can be cited in AI search results.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
