import type { Metadata } from "next";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const settings = await getSettings();
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold sm:text-4xl text-[#172044]">Terms & Conditions</h1>
      <div className="mt-6 space-y-4 leading-7 text-[#5d6b88]">
        <p>Photos, videos, and stories on {settings.siteName} are published by the studio for visitors to browse. Puzzle pages open the real catalog records.</p>
        <p>Paid checkout creates a real order record. Shipping rates, free-shipping thresholds, and enabled payment methods follow the store commerce settings at the time of purchase.</p>
        <p>The cart keeps a personal list of catalog items in this browser until checkout. Promo codes and taxes display according to current store configuration.</p>
        <p>Contact {settings.contactEmail} if a page should be corrected or removed.</p>
      </div>
    </article>
  );
}
