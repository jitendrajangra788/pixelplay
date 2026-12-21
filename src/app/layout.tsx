import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Outfit, Syne } from "next/font/google";
import { getSettings } from "@/lib/queries";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
});

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export const viewport: Viewport = {
  themeColor: "#070707",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = settings.seoTitle || "Wooden IQ Puzzles & Brain Teasers | A3 IQ Puzzle";
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: title,
      template: `%s · ${settings.siteName}`,
    },
    description: settings.seoDescription,
    applicationName: settings.siteName,
    keywords: settings.seoKeywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    category: "shopping",
    creator: settings.siteName,
    publisher: settings.siteName,
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: settings.siteName,
      title,
      description: settings.seoDescription,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: settings.seoDescription,
    },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${outfit.variable} ${syne.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        {GA_ID ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
