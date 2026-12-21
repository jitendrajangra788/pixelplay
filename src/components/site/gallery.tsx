"use client";

import { useState } from "react";
import { Cover } from "@/components/site/cover";
import { PhotoLightbox } from "@/components/site/photo-lightbox";

export type GalleryItem = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
};

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);

  if (!items.length) {
    return <p className="rounded-2xl border border-dashed border-white/15 px-5 py-8 text-sm text-muted">No photos in this view yet.</p>;
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 md:gap-4">
        {items.map((item, itemIndex) => (
          <li key={item.id} className={itemIndex === 0 ? "col-span-2 md:col-span-1" : ""}>
            <button
              type="button"
              className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 text-left sm:rounded-2xl"
              onClick={() => setIndex(itemIndex)}
              aria-label={`Open photo: ${item.title}`}
            >
              <Cover src={item.imageUrl} alt={item.title} className="transition duration-500 group-hover:scale-105" />
              <span className="media-label absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950/90 to-transparent p-2 pt-8 sm:p-3 sm:pt-10">
                <span className="line-clamp-2 text-xs font-medium text-white sm:text-sm">{item.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <PhotoLightbox
        photos={items.map((item) => ({
          id: item.id,
          src: item.imageUrl,
          alt: item.title,
          title: item.title,
          description: item.description,
          eyebrow: item.category,
        }))}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
