"use client";

import { useMemo, useRef, useState } from "react";
import { Cover } from "@/components/site/cover";
import { PhotoLightbox } from "@/components/site/photo-lightbox";
import { ShareButtons } from "@/components/site/share-buttons";
import { useShop } from "@/components/site/shop-provider";
import type { ParsedVideo } from "@/lib/video";

type GalleryImage = { id: string; imageUrl: string; alt: string };

type MediaItem =
  | { kind: "image"; id: string; imageUrl: string; alt: string }
  | { kind: "video"; id: "video"; video: ParsedVideo };

export function PuzzleGallery({
  images,
  name,
  video = null,
  puzzleId,
  share,
  discount = 0,
}: {
  images: GalleryImage[];
  name: string;
  video?: ParsedVideo | null;
  puzzleId?: string;
  discount?: number;
  share?: { url: string; image?: string };
}) {
  const shop = useShop();
  const media = useMemo<MediaItem[]>(() => {
    const items: MediaItem[] = images.map((image) => ({ kind: "image" as const, ...image }));
    if (video) items.push({ kind: "video", id: "video", video });
    return items;
  }, [images, video]);

  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const multi = media.length > 1;
  const photos = useMemo(
    () => images.map((image) => ({ id: image.id, src: image.imageUrl, alt: image.alt || name })),
    [images, name],
  );
  const wishRef = puzzleId ? { kind: "puzzle" as const, id: puzzleId } : null;
  const saved = wishRef ? shop.has("wishlist", wishRef) : false;

  if (!media.length) {
    return <div className="aspect-square rounded-3xl bg-[#1a1612]" />;
  }

  const coverForVideo = images[0]?.imageUrl ?? video?.thumbnail ?? null;

  function goTo(index: number, smooth = true) {
    const track = trackRef.current;
    const next = Math.max(0, Math.min(media.length - 1, index));
    setActive(next);
    if (track) track.scrollTo({ left: next * track.clientWidth, behavior: smooth ? "smooth" : "instant" });
  }

  function onScroll() {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== active && index >= 0 && index < media.length) setActive(index);
  }

  const arrow =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/15 transition hover:bg-black/80 disabled:opacity-0 lg:grid";

  return (
    <div className={`grid gap-3 ${multi ? "lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:gap-4" : ""}`}>
      {multi ? (
        <div className="order-2 hidden gap-2 lg:order-1 lg:flex lg:flex-col">
          {media.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.kind === "video" ? "Show product video" : `Show image ${index + 1}`}
                aria-pressed={selected}
                onClick={() => goTo(index)}
                className={`relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-2xl border bg-[#14110e] transition ${
                  selected ? "border-[#c9a227] shadow-[0_0_0_1px_rgba(201,162,39,0.35)]" : "border-[#d4af37]/20 hover:border-[#d4af37]/45"
                }`}
              >
                {item.kind === "image" ? (
                  <Cover src={item.imageUrl} alt="" fit="cover" quality={80} sizes="72px" />
                ) : (
                  <VideoThumb cover={coverForVideo} small />
                )}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className={multi ? "order-1 min-w-0 lg:order-2" : "min-w-0"}>
        <div className="relative overflow-hidden rounded-[1.75rem] border border-[#d4af37]/25 bg-[#ffffff] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.15)]">
          <div
            ref={trackRef}
            onScroll={onScroll}
            className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-roledescription="carousel"
            aria-label={`${name} photos`}
          >
            {media.map((item, index) => (
              <div
                key={item.id}
                className={`relative aspect-square w-full shrink-0 snap-center snap-always ${item.kind === "video" ? "bg-black" : "bg-[#ffffff]"}`}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${media.length}`}
              >
                {item.kind === "image" ? (
                  <button
                    type="button"
                    className="absolute inset-2 cursor-zoom-in sm:inset-6"
                    onClick={() => setViewer(Math.max(0, images.findIndex((image) => image.id === item.id)))}
                    aria-label="Open full-screen photo"
                  >
                    <Cover
                      src={item.imageUrl}
                      alt={item.alt || name}
                      priority={index === 0}
                      fit="contain"
                      quality={90}
                      sizes="(min-width: 1024px) 42vw, 100vw"
                    />
                  </button>
                ) : index === active ? (
                  <div className="absolute inset-0 flex items-center justify-center">
                    {item.video.provider === "file" ? (
                      <video
                        key={item.video.embedUrl}
                        controls
                        playsInline
                        autoPlay
                        preload="metadata"
                        poster={coverForVideo ?? undefined}
                        src={item.video.embedUrl}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <iframe
                        key={item.video.embedUrl}
                        className="h-full w-full"
                        src={`${item.video.embedUrl}${item.video.embedUrl.includes("?") ? "&" : "?"}autoplay=1`}
                        title={`${name} product video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                ) : (
                  <button type="button" onClick={() => goTo(index)} className="absolute inset-0" aria-label="Play product video">
                    <VideoThumb cover={coverForVideo} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {discount > 0 ? (
            <span className="pointer-events-none absolute left-3 top-3 grid h-14 w-14 place-items-center rounded-full bg-[#CC0C39] text-center text-white shadow-[0_6px_16px_-6px_rgba(204,12,57,0.7)] sm:h-16 sm:w-16">
              <span className="leading-none">
                <span className="block text-base font-bold sm:text-lg">{discount}%</span>
                <span className="block text-[10px] font-semibold uppercase tracking-wide sm:text-[11px]">off</span>
              </span>
            </span>
          ) : null}

          {multi ? (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => goTo(active - 1)} disabled={active === 0} className={`${arrow} left-3`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="m15 6-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => goTo(active + 1)}
                disabled={active === media.length - 1}
                className={`${arrow} right-3`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </button>
              <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white">
                {active + 1} / {media.length}
              </p>
            </>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <span />
          <div className="flex items-center justify-center gap-2">
            {multi
              ? media.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Go to ${item.kind === "video" ? "video" : `photo ${index + 1}`}`}
                    aria-current={index === active ? "true" : undefined}
                    className={`h-2.5 rounded-full transition-all ${index === active ? "w-6 bg-[#D4AF37]" : "w-2.5 bg-[#5a5245] hover:bg-[#8a7a50]"}`}
                  />
                ))
              : null}
          </div>
          <div className="flex items-center justify-end gap-2">
            {wishRef ? (
              <button
                type="button"
                onClick={() => shop.toggleWish(wishRef)}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                title={saved ? "Saved" : "Save"}
                className={`grid h-11 w-11 place-items-center rounded-full border bg-[#151515] transition hover:border-[#D4AF37] hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                  saved ? "border-[#D4AF37] text-[#D4AF37]" : "border-[#D4AF37]/35 text-[#F5F3EB]"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
                </svg>
              </button>
            ) : null}
            {share ? <ShareButtons variant="icon" url={share.url} title={name} image={share.image} /> : null}
          </div>
        </div>
      </div>

      <PhotoLightbox
        photos={photos}
        index={viewer}
        onIndexChange={(next) => {
          setViewer(next);
          const mediaIndex = media.findIndex((item) => item.id === photos[next]?.id);
          if (mediaIndex >= 0) goTo(mediaIndex, false);
        }}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}

function VideoThumb({ cover, small = false }: { cover: string | null; small?: boolean }) {
  return (
    <>
      {cover ? <Cover src={cover} alt="" fit="cover" quality={70} sizes={small ? "72px" : "100vw"} /> : <span className="absolute inset-0 bg-[#1a1612]" />}
      <span className="absolute inset-0 bg-black/45" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span
          className={`flex items-center justify-center rounded-full bg-[#e4c65a] font-bold text-[#1a1408] shadow-md ${small ? "h-7 w-7 text-[10px]" : "h-14 w-14 text-lg"}`}
        >
          ▶
        </span>
      </span>
      {small ? (
        <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 py-px text-[8px] font-bold uppercase tracking-wide text-white">Video</span>
      ) : null}
    </>
  );
}
