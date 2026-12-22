import type { Setting } from "@prisma/client";
import { siteUrl } from "@/lib/utils";

export function absoluteUrl(path: string) {
  if (!path) return siteUrl();
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function rupees(cents: number) {
  return (cents / 100).toFixed(2);
}

export function oneYearFromToday() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

export function plainText(html: string, max = 300) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function jsonLdHtml(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function socialProfiles(settings: Setting) {
  return [settings.instagram, settings.youtube, settings.facebook, settings.twitter]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value && /^https?:\/\//i.test(value)));
}

export function siteGraph(settings: Setting) {
  const base = siteUrl();
  const orgId = `${base}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "OnlineStore"],
        "@id": orgId,
        name: settings.siteName,
        alternateName: ["a3iqpuzzle", "A3 IQ Puzzles", "A3IQPuzzle", "A3iqpuzzle"],
        url: base,
        logo: absoluteUrl("/icon.svg"),
        image: settings.heroImage ? absoluteUrl(settings.heroImage) : absoluteUrl("/opengraph-image"),
        description: settings.seoDescription,
        slogan: settings.tagline,
        email: settings.contactEmail || undefined,
        telephone: settings.contactPhone || undefined,
        address: {
          "@type": "PostalAddress",
          streetAddress: settings.contactAddress || undefined,
          addressLocality: "Jaipur",
          addressRegion: "Rajasthan",
          addressCountry: "IN",
        },
        areaServed: { "@type": "Country", name: "India" },
        currenciesAccepted: settings.currency || "INR",
        sameAs: socialProfiles(settings),
        contactPoint: settings.contactEmail || settings.contactPhone
          ? {
              "@type": "ContactPoint",
              contactType: "customer support",
              email: settings.contactEmail || undefined,
              telephone: settings.contactPhone || undefined,
              areaServed: "IN",
              availableLanguage: ["English", "Hindi"],
            }
          : undefined,
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: settings.siteName,
        alternateName: ["a3iqpuzzle", "A3 IQ Puzzles", "A3IQPuzzle"],
        description: settings.seoDescription,
        inLanguage: "en-IN",
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${base}/puzzles?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}
