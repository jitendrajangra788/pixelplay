"use client";

import { useEffect, useRef } from "react";
import { Cover } from "@/components/site/cover";
import { useScrollLock } from "@/lib/use-scroll-lock";

export type LightboxPhoto = {
  id: string;
  src: string;
  alt: string;
  title?: string;
  description?: string;
  eyebrow?: string;
};

const SWIPE_DISTANCE = 50;

export function PhotoLightbox({
  photos,
  index,
  onIndexChange,
  onClose,
}: {
  photos: LightboxPhoto[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const open = index !== null && Boolean(photos[index]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = photos.length;

  useScrollLock(open);

  useEffect(() => {
    if (!open || index === null) return;
    closeRef.current?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (index === null) return;
      if (event.key === "Escape") onClose();
      if (count > 1 && event.key === "ArrowRight") onIndexChange((index + 1) % count);
      if (count > 1 && event.key === "ArrowLeft") onIndexChange((index - 1 + count) % count);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, count, onClose, onIndexChange]);

  if (!open || index === null) return null;
  const current = photos[index];
  const multi = count > 1;
  const go = (step: number) => onIndexChange((index + step + count) % count);

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-[#050505]/97 text-white backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={current.title || current.alt || "Photo"}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (multi && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) onClose();
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-3 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-5">
        <p className="min-w-0 truncate text-sm font-medium text-white/80">{multi ? `${index + 1} / ${count}` : ""}</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]"
          aria-label="Close photo"
        >
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15" />
          </svg>
        </button>
      </div>

      <div className="relative min-h-0 flex-1 touch-pan-y select-none" onClick={(event) => event.target === event.currentTarget && onClose()}>
        <div className="absolute inset-x-2 inset-y-1 sm:inset-x-20 sm:inset-y-2">
          <Cover key={current.id} src={current.src} alt={current.alt} fit="contain" quality={90} sizes="100vw" priority />
        </div>
        {multi ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/15 transition hover:bg-black/75 sm:left-5 sm:h-12 sm:w-12"
              aria-label="Previous photo"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12.5 4.5 7 10l5.5 5.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/15 transition hover:bg-black/75 sm:right-5 sm:h-12 sm:w-12"
              aria-label="Next photo"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M7.5 4.5 13 10l-5.5 5.5" />
              </svg>
            </button>
          </>
        ) : null}
      </div>

      {current.title || current.description || current.eyebrow ? (
        <div className="max-h-[28dvh] shrink-0 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-8">
          {current.eyebrow ? <p className="text-[11px] uppercase tracking-[0.16em] text-[#e4c65a]">{current.eyebrow}</p> : null}
          {current.title ? <h2 className="mt-1 font-display text-lg text-white sm:text-2xl">{current.title}</h2> : null}
          {current.description ? <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#b7aea0]">{current.description}</p> : null}
        </div>
      ) : (
        <div className="shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]" />
      )}

      {multi ? (
        <p className="pointer-events-none absolute inset-x-0 bottom-[calc(0.25rem+env(safe-area-inset-bottom))] text-center text-[10px] text-white/35 sm:hidden">
          Swipe for more
        </p>
      ) : null}
    </div>
  );
}
