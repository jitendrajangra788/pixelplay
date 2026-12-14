"use client";

import { useState } from "react";
import { Cover } from "@/components/site/cover";

export function PuzzleGallery({
  images,
  name,
}: {
  images: { id: string; imageUrl: string; alt: string }[];
  name: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];
  const multi = images.length > 1;
  if (!current) {
    return <div className="aspect-[4/5] rounded-3xl bg-[#1a1612] sm:aspect-square" />;
  }

  return (
    <div className={`grid gap-3 ${multi ? "lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:gap-4" : ""}`}>
      {multi ? (
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 lg:order-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Show image ${index + 1}`}
              aria-pressed={index === active}
              onClick={() => setActive(index)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border bg-[#14110e] transition lg:h-[4.5rem] lg:w-[4.5rem] ${
                index === active
                  ? "border-[#c9a227] shadow-[0_0_0_1px_rgba(201,162,39,0.35)]"
                  : "border-[#d4af37]/20 hover:border-[#d4af37]/45"
              }`}
            >
              <Cover src={image.imageUrl} alt="" fit="cover" quality={80} sizes="72px" />
            </button>
          ))}
        </div>
      ) : null}

      <div className={multi ? "order-1 lg:order-2" : ""}>
        <div className="relative overflow-hidden rounded-[1.75rem] border border-[#d4af37]/25 bg-[linear-gradient(180deg,#14110e_0%,#1a1612_100%)] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.15)]">
          <div className="relative aspect-[4/5] sm:aspect-square">
            <div className="absolute inset-3 sm:inset-6">
              <Cover
                src={current.imageUrl}
                alt={current.alt || name}
                priority
                fit="contain"
                quality={90}
                sizes="(min-width: 1024px) 42vw, 100vw"
              />
            </div>
          </div>
          {multi ? (
            <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white">
              {active + 1} / {images.length}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
