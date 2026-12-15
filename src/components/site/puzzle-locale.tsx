"use client";

import { useMemo, useState, type ReactNode } from "react";
import { looksLikeHtml, sanitizeRichHtml } from "@/lib/sanitize-html";

function RichOrPlain({ value, className }: { value: string; className?: string }) {
  if (!value) return null;
  if (looksLikeHtml(value)) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(value) }}
      />
    );
  }
  return <p className={className}>{value}</p>;
}

type Locale = "en" | "hi";

export function PuzzleLocalizedContent({
  nameEn,
  nameHi = "",
  shortEn = "",
  shortHi = "",
  descriptionEn,
  descriptionHi = "",
  instructionsEn = "",
  instructionsHi = "",
  actions,
}: {
  nameEn: string;
  nameHi?: string;
  shortEn?: string;
  shortHi?: string;
  descriptionEn: string;
  descriptionHi?: string;
  instructionsEn?: string;
  instructionsHi?: string;
  actions?: ReactNode;
}) {
  const hasHindi = Boolean(
    nameHi.trim() || shortHi.trim() || descriptionHi.trim() || instructionsHi.trim(),
  );
  const [locale, setLocale] = useState<Locale>("en");

  const copy = useMemo(() => {
    const hi = locale === "hi" && hasHindi;
    return {
      name: hi && nameHi.trim() ? nameHi.trim() : nameEn,
      short: hi && shortHi.trim() ? shortHi.trim() : shortEn,
      description: hi && descriptionHi.trim() ? descriptionHi.trim() : descriptionEn,
      instructions: hi && instructionsHi.trim() ? instructionsHi.trim() : instructionsEn,
      descriptionTitle: hi ? "विवरण" : "Product details",
      instructionsTitle: hi ? "पज़ल लक्ष्य" : "How to play",
    };
  }, [
    descriptionEn,
    descriptionHi,
    hasHindi,
    instructionsEn,
    instructionsHi,
    locale,
    nameEn,
    nameHi,
    shortEn,
    shortHi,
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="min-w-0 flex-1 overflow-visible pb-[0.1em] font-[family-name:var(--font-display)] text-[2rem] font-semibold leading-[1.22] tracking-tight text-[#f3eee4] sm:text-[2.55rem]">
          {copy.name}
        </h1>
        {hasHindi ? (
          <div
            className="inline-flex shrink-0 rounded-full border border-[#d4af37]/25 bg-[#14110e] p-0.5 text-[11px] font-semibold shadow-sm"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-full px-3 py-1.5 transition ${
                locale === "en" ? "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]" : "text-[#9a9080] hover:text-[#e8d48a]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLocale("hi")}
              className={`rounded-full px-3 py-1.5 transition ${
                locale === "hi" ? "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]" : "text-[#9a9080] hover:text-[#e8d48a]"
              }`}
            >
              हिंदी
            </button>
          </div>
        ) : null}
      </div>

      {copy.short ? (
        <p className="mt-3 max-w-lg text-[0.95rem] leading-6 text-neutral-600">{copy.short}</p>
      ) : null}

      {actions}

      <div className="mt-9 divide-y divide-[#d4af37]/15 border-y border-[#d4af37]/15">
        <details open className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#f3eee4]">
            <span>{copy.descriptionTitle}</span>
            <span className="text-lg text-neutral-400 transition group-open:rotate-45">+</span>
          </summary>
          <RichOrPlain
            value={copy.description}
            className="puzzle-richtext pb-5 text-[0.95rem] leading-7 text-neutral-700 [&_a]:text-[#c9a227] [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[#f3eee4] [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 whitespace-pre-line"
          />
        </details>

        {copy.instructions ? (
          <details className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#f3eee4]">
              <span>{copy.instructionsTitle}</span>
              <span className="text-lg text-neutral-400 transition group-open:rotate-45">+</span>
            </summary>
            <RichOrPlain
              value={copy.instructions}
              className="puzzle-richtext pb-5 text-[0.95rem] leading-7 text-neutral-700 [&_a]:text-[#c9a227] [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 whitespace-pre-line"
            />
          </details>
        ) : null}
      </div>
    </div>
  );
}
