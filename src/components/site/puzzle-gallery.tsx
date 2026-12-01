"use client";

import { useState } from "react";
import { Cover } from "@/components/site/cover";

export function PuzzleGallery({ images, name }: { images: { id: string; imageUrl: string; alt: string }[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];
  if (!current) return <div className="aspect-square rounded-[1.75rem] bg-[#f4f5fa]" />;

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[1.75rem] border border-[#e7e9f2] bg-[#f6f7fb]">
        <Cover src={current.imageUrl} alt={current.alt || name} priority sizes="(min-width: 1024px) 45vw, 100vw" />
      </div>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Show image ${index + 1}`}
              onClick={() => setActive(index)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border ${index === active ? "border-[#9a7428]" : "border-[#e7e9f2]"}`}
            >
              <Cover src={image.imageUrl} alt="" sizes="64px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
