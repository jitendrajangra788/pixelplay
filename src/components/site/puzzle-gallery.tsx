"use client";

import { useMemo, useState } from "react";
import { Cover } from "@/components/site/cover";
import { PhotoLightbox } from "@/components/site/photo-lightbox";
import type { ParsedVideo } from "@/lib/video";

type GalleryImage = { id: string; imageUrl: string; alt: string };

type MediaItem =
  | { kind: "image"; id: string; imageUrl: string; alt: string }
  | { kind: "video"; id: "video"; video: ParsedVideo };

export function PuzzleGallery({
  images,
  name,
  video = null,
}: {
  images: GalleryImage[];
  name: string;
  video?: ParsedVideo | null;
}) {
  const media = useMemo<MediaItem[]>(() => {
    const items: MediaItem[] = images.map((image) => ({ kind: "image" as const, ...image }));
    if (video) items.push({ kind: "video", id: "video", video });
    return items;
  }, [images, video]);

  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const current = media[active] ?? media[0];
  const multi = media.length > 1;
  const photos = useMemo(
    () => images.map((image) => ({ id: image.id, src: image.imageUrl, alt: image.alt || name })),
    [images, name],
  );

  if (!current) {
    return <div className="aspect-square rounded-3xl bg-[#1a1612]" />;
  }

  const coverForVideo = images[0]?.imageUrl ?? video?.thumbnail ?? null;

  return (
    <div className={`grid gap-3 ${multi ? "lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:gap-4" : ""}`}>
      {multi ? (
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 lg:order-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {media.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.kind === "video" ? "Show product video" : `Show image ${index + 1}`}
                aria-pressed={selected}
                onClick={() => setActive(index)}
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border bg-[#14110e] transition lg:h-[4.5rem] lg:w-[4.5rem] ${
                  selected
                    ? "border-[#c9a227] shadow-[0_0_0_1px_rgba(201,162,39,0.35)]"
                    : "border-[#d4af37]/20 hover:border-[#d4af37]/45"
                }`}
              >
                {item.kind === "image" ? (
                  <Cover src={item.imageUrl} alt="" fit="cover" quality={80} sizes="72px" />
                ) : (
                  <>
                    {coverForVideo ? (
                      <Cover src={coverForVideo} alt="" fit="cover" quality={70} sizes="72px" />
                    ) : (
                      <span className="absolute inset-0 bg-[#1a1612]" />
                    )}
                    <span className="absolute inset-0 bg-black/45" />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e4c65a] text-[10px] font-bold text-[#1a1408] shadow-md">
                        ▶
                      </span>
                    </span>
                    <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 py-px text-[8px] font-bold uppercase tracking-wide text-white">
                      Video
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className={multi ? "order-1 lg:order-2" : ""}>
        <div className="relative overflow-hidden rounded-[1.75rem] border border-[#d4af37]/25 bg-[linear-gradient(180deg,#14110e_0%,#1a1612_100%)] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.15)]">
          <div className={`relative aspect-square ${current.kind === "image" ? "bg-[#ffffff]" : ""}`}>
            {current.kind === "image" ? (
              <button
                type="button"
                className="absolute inset-2 cursor-zoom-in sm:inset-6"
                onClick={() => setViewer(Math.max(0, images.findIndex((image) => image.id === current.id)))}
                aria-label="Open full-screen photo"
              >
                <Cover
                  src={current.imageUrl}
                  alt={current.alt || name}
                  priority
                  fit="contain"
                  quality={90}
                  sizes="(min-width: 1024px) 42vw, 100vw"
                />
                <span className="pointer-events-none absolute left-0 top-0 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/15">
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M8.5 3.5h-5v5M11.5 3.5h5v5M8.5 16.5h-5v-5M11.5 16.5h5v-5" />
                  </svg>
                </span>
              </button>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-black">
                {current.video.provider === "file" ? (
                  <video
                    key={current.video.embedUrl}
                    controls
                    playsInline
                    autoPlay
                    preload="metadata"
                    poster={coverForVideo ?? undefined}
                    src={current.video.embedUrl}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <iframe
                    key={current.video.embedUrl}
                    className="h-full w-full"
                    src={`${current.video.embedUrl}${current.video.embedUrl.includes("?") ? "&" : "?"}autoplay=1`}
                    title={`${name} product video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
            )}
          </div>
          {multi ? (
            <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white">
              {current.kind === "video" ? "Video" : `${Math.min(active + 1, images.length)} / ${images.length}`}
            </p>
          ) : null}
        </div>
      </div>
      <PhotoLightbox
        photos={photos}
        index={viewer}
        onIndexChange={(next) => {
          setViewer(next);
          const mediaIndex = media.findIndex((item) => item.id === photos[next]?.id);
          if (mediaIndex >= 0) setActive(mediaIndex);
        }}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}
