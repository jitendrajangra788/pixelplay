import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send a note to A3 IQ Puzzles.",
};

export default async function ContactPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:py-16">
      <div>
        <h1 className="text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl md:text-5xl">Contact</h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-neutral-500 sm:mt-4 sm:text-base">
          Questions about a puzzle or an order? Send us a note.
        </p>
        <dl className="mt-8 space-y-3 text-sm text-neutral-700">
          <div>
            <dt className="sr-only">Email</dt>
            <dd>
              <a className="hover:text-black" href={`mailto:${settings.contactEmail}`}>
                {settings.contactEmail || "[YOUR EMAIL]"}
              </a>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Phone</dt>
            <dd>
              <a className="hover:text-black" href={`tel:${settings.contactPhone}`}>
                {settings.contactPhone || "[YOUR PHONE]"}
              </a>
            </dd>
          </div>
        </dl>
      </div>
      <ContactForm />
    </div>
  );
}
