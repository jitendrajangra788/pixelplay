import type { Metadata } from "next";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const settings = await getSettings();
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-[1.85rem] font-semibold sm:text-4xl text-[#172044]">Privacy Policy</h1>
      <div className="mt-6 space-y-4 leading-7 text-[#5d6b88]">
        <p>{settings.siteName} stores the messages you send through the contact form and the newsletter, including your name and email address, so the studio can reply.</p>
        <p>Checkout orders store shipping details and payment method metadata needed to fulfill purchases. Card numbers are not kept by the studio.</p>
        <p>Your cart and wishlist stay in this browser. They are not written to the studio database.</p>
        <p>Questions about this page can go to <a className="text-[#9a7428]" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>.</p>
      </div>
    </article>
  );
}
