import type { Metadata } from "next";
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

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: "Wooden IQ Puzzles & Brain Teasers | A3 IQ Puzzles",
      template: `%s · ${settings.siteName}`,
    },
    description: settings.seoDescription,
    keywords: settings.seoKeywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    openGraph: {
      title: settings.seoTitle || settings.siteName,
      description: settings.seoDescription,
      images: settings.heroImage ? [settings.heroImage] : undefined,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${syne.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
