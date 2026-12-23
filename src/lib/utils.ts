export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function firstParam(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || "";
}

export function parsePage(value: string | string[] | undefined) {
  const raw = Number(firstParam(value));
  if (!Number.isFinite(raw) || raw < 1) return 1;
  return Math.floor(raw);
}

export function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

/** Plain INR string with a non-breaking space so ₹ never sits on top of digits. */
export function formatMoney(cents: number) {
  const { symbol, amount } = moneyParts(cents);
  return `${symbol}\u00A0${amount}`;
}

/** Amazon-style parts: symbol + amount without ₹ glued awkwardly */
export function moneyParts(cents: number) {
  const amount = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
  return { symbol: "₹", amount };
}

export function discountPercent(priceCents: number, compareAtCents: number) {
  if (compareAtCents <= priceCents || priceCents <= 0) return 0;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

export function dollarsToCents(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
}

export function centsToDollars(cents: number) {
  return (cents / 100).toFixed(2);
}

export function ratingOf(reviews: { rating: number }[]) {
  if (!reviews.length) return { rating: 0, reviewCount: 0 };
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return { rating: Math.round((total / reviews.length) * 10) / 10, reviewCount: reviews.length };
}

export function excerpt(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function readingMinutes(html: string) {
  const words = html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function checked(formData: FormData, name: string) {
  const values = formData.getAll(name).map(String);
  // CheckField posts "true"; bare HTML checkboxes post "on".
  return values.includes("true") || values.includes("on");
}

export function tally(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function pageCount(total: number, size: number) {
  return Math.max(1, Math.ceil(total / size));
}

/**
 * Admin uploads are written after `next start`, so the image optimizer cannot see them
 * (it 404s until the next restart). nginx serves /uploads directly and they are already
 * compressed WebP, so skip optimisation for them.
 */
export function isUploadedMedia(src?: string | null) {
  return Boolean(src?.startsWith("/uploads/"));
}

export const PRODUCTION_SITE_URL = "https://a3iqpuzzle.com";

export function siteUrl() {
  const fallback = process.env.NODE_ENV === "production" ? PRODUCTION_SITE_URL : "http://localhost:3000";
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
}

export function hostLabel(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export function withQuery(pathname: string, params: Record<string, string | undefined>, page?: number) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  if (page && page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
