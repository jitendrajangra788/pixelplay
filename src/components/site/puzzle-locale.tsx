"use client";

import { useMemo, useState, type ReactNode } from "react";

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
        <h1 className="min-w-0 flex-1 font-[family-name:var(--font-display)] text-[2rem] font-semibold leading-[1.12] tracking-tight text-[#14110e] sm:text-[2.55rem]">
          {copy.name}
        </h1>
        {hasHindi ? (
          <div
            className="inline-flex shrink-0 rounded-full border border-neutral-200 bg-white p-0.5 text-[11px] font-semibold shadow-sm"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-full px-3 py-1.5 transition ${
                locale === "en" ? "bg-[#14110e] text-white" : "text-neutral-600 hover:text-black"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLocale("hi")}
              className={`rounded-full px-3 py-1.5 transition ${
                locale === "hi" ? "bg-[#14110e] text-white" : "text-neutral-600 hover:text-black"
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

      <div className="mt-9 divide-y divide-neutral-200 border-y border-neutral-200">
        <details open className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#14110e]">
            <span>{copy.descriptionTitle}</span>
            <span className="text-lg text-neutral-400 transition group-open:rotate-45">+</span>
          </summary>
          <p className="pb-5 whitespace-pre-line text-[0.95rem] leading-7 text-neutral-700">{copy.description}</p>
        </details>

        {copy.instructions ? (
          <details className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold tracking-wide text-[#14110e]">
              <span>{copy.instructionsTitle}</span>
              <span className="text-lg text-neutral-400 transition group-open:rotate-45">+</span>
            </summary>
            <p className="pb-5 whitespace-pre-line text-[0.95rem] leading-7 text-neutral-700">{copy.instructions}</p>
          </details>
        ) : null}
      </div>
    </div>
  );
}
