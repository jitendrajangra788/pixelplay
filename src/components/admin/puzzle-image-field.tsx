"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FieldError } from "@/components/admin/fields";
import { cn } from "@/lib/utils";

const MAX_IMAGES = 8;
const CLIENT_MAX_EDGE = 1600;
const CLIENT_JPEG_QUALITY = 0.82;

type ExistingImage = { id: string; imageUrl: string; alt: string; sortOrder?: number };
type PreviewItem = { id: string; name: string; url: string; file: File };

const EMPTY_EXISTING: ExistingImage[] = [];

async function compressForUpload(file: File): Promise<File> {
  if (file.size < 350_000) return file;
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (/\.(heic|heif)$/i.test(file.name) || file.type.includes("heic") || file.type.includes("heif")) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, CLIENT_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", CLIENT_JPEG_QUALITY);
    });
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}

export function PuzzleImageField({
  existing = EMPTY_EXISTING,
  error,
  defaultAlt = "",
  onPreviewUrlsChange,
}: {
  existing?: ExistingImage[];
  error?: string;
  defaultAlt?: string;
  onPreviewUrlsChange?: (urls: string[]) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<PreviewItem[]>([]);
  const [saved, setSaved] = useState<ExistingImage[]>(() =>
    [...existing].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
  );
  const [removeIds, setRemoveIds] = useState<Set<string>>(() => new Set());
  const [dragOver, setDragOver] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const previewsRef = useRef(previews);
  previewsRef.current = previews;
  const lastUrlsRef = useRef<string>("");

  const kept = useMemo(() => saved.filter((image) => !removeIds.has(image.id)), [saved, removeIds]);
  const keptCount = kept.length;
  const total = keptCount + previews.length;
  const remaining = Math.max(0, MAX_IMAGES - total);
  // Save order is existing (kept) first, then newly uploaded — match that in preview.
  const heroUrl = kept[0]?.imageUrl || previews[0]?.url || "";
  const existingKey = kept.map((item) => item.imageUrl).join("|");

  useEffect(() => {
    return () => {
      for (const item of previewsRef.current) URL.revokeObjectURL(item.url);
    };
  }, []);

  useEffect(() => {
    const urls = [...kept.map((item) => item.imageUrl), ...previews.map((item) => item.url)];
    const key = urls.join("\0");
    if (key === lastUrlsRef.current) return;
    lastUrlsRef.current = key;
    onPreviewUrlsChange?.(urls);
  }, [previews, existingKey, kept, onPreviewUrlsChange]);

  // React resets the form after every action, even a failed one; put the still-previewed files back.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const restore = () => setTimeout(() => syncInputFiles(previewsRef.current), 0);
    form.addEventListener("reset", restore);
    return () => form.removeEventListener("reset", restore);
  }, []);

  function syncInputFiles(next: PreviewItem[]) {
    const input = inputRef.current;
    if (!input) return;
    const transfer = new DataTransfer();
    for (const item of next) transfer.items.add(item.file);
    input.files = transfer.files;
  }

  function addFiles(fileList: FileList | File[] | null) {
    const incoming = Array.from(fileList ?? []).filter(
      (file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name),
    );
    if (!incoming.length) return;

    const room = Math.max(0, MAX_IMAGES - keptCount - previewsRef.current.length);
    const selected = incoming.slice(0, room);
    if (!selected.length) return;

    setCompressing(true);
    void (async () => {
      try {
        const compressed = await Promise.all(selected.map((file) => compressForUpload(file)));
        setPreviews((prev) => {
          const space = Math.max(0, MAX_IMAGES - keptCount - prev.length);
          const additions = compressed.slice(0, space).map((file) => ({
            id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            url: URL.createObjectURL(file),
            file,
          }));
          const next = [...prev, ...additions];
          queueMicrotask(() => syncInputFiles(next));
          return next;
        });
      } finally {
        setCompressing(false);
      }
    })();
  }

  function removePreview(id: string) {
    setPreviews((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((item) => item.id !== id);
      queueMicrotask(() => syncInputFiles(next));
      return next;
    });
  }

  function movePreview(id: string, direction: -1 | 1) {
    setPreviews((prev) => {
      const index = prev.findIndex((item) => item.id === id);
      if (index < 0) return prev;
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      queueMicrotask(() => syncInputFiles(next));
      return next;
    });
  }

  function moveSaved(id: string, direction: -1 | 1) {
    setSaved((prev) => {
      const visible = prev.filter((image) => !removeIds.has(image.id));
      const index = visible.findIndex((image) => image.id === id);
      if (index < 0) return prev;
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= visible.length) return prev;
      const reordered = [...visible];
      const [item] = reordered.splice(index, 1);
      reordered.splice(nextIndex, 0, item);
      const removed = prev.filter((image) => removeIds.has(image.id));
      return [...reordered, ...removed];
    });
  }

  function toggleRemove(id: string) {
    setRemoveIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="grid gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-neutral-800">
          Photos <span className="font-normal text-neutral-500">· first = cover · ← → order</span>
        </p>
        <span className="rounded-full bg-[#1c1f26] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#e4c65a]">
          {total}/{MAX_IMAGES}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_9.5rem]">
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-[#0f0d0a]">
          {heroUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeId ? findUrl(activeId, previews, kept) || heroUrl : heroUrl}
              alt=""
              className="aspect-[2/1] w-full object-cover sm:aspect-[5/2]"
            />
          ) : (
            <div className="flex aspect-[2/1] flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#1a1612] to-[#0c0a08] px-4 text-center sm:aspect-[5/2]">
              <p className="text-xs font-medium text-[#f3eee4]">Cover photo</p>
              <p className="text-[10px] text-[#9a9080]">Add photos on the right</p>
            </div>
          )}
        </div>

        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            if (remaining > 0) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            if (remaining > 0) addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-2 py-3 text-center transition sm:min-h-0",
            dragOver
              ? "border-[#c9a227] bg-[#fffbeb]"
              : "border-neutral-300 bg-[#faf9f6] hover:border-[#c9a227]/60 hover:bg-white",
            remaining === 0 ? "cursor-not-allowed opacity-50" : "",
          )}
        >
          <span className="text-lg font-light text-[#9a7b1f]">+</span>
          <span className="mt-1 text-[11px] font-semibold text-neutral-900">{remaining ? "Add photos" : "Full"}</span>
          <span className="mt-0.5 text-[10px] text-neutral-500">{compressing ? "Optimizing…" : "PNG JPG WEBP"}</span>
          <input
            ref={inputRef}
            id={inputId}
            name="images"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
            multiple
            disabled={remaining === 0}
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
          />
        </label>
      </div>

      <FieldError message={error} />

      {previews.length ? (
        <GalleryStrip
          title={`New · ${previews.length}`}
          titleClass="text-emerald-700"
          hint="Pehli = cover"
        >
          {previews.map((preview, index) => (
            <PhotoTile
              key={preview.id}
              src={preview.url}
              alt={preview.name}
              index={index}
              isCover={index === 0}
              onHover={() => setActiveId(preview.id)}
              onLeave={() => setActiveId(null)}
              onMoveLeft={index > 0 ? () => movePreview(preview.id, -1) : undefined}
              onMoveRight={index < previews.length - 1 ? () => movePreview(preview.id, 1) : undefined}
              onRemove={() => removePreview(preview.id)}
            />
          ))}
        </GalleryStrip>
      ) : null}

      {saved.length ? (
        <GalleryStrip
          title={`On product · ${kept.length}${removeIds.size ? ` · ${removeIds.size} removing` : ""}`}
          titleClass="text-neutral-600"
          hint="← → order · first is cover"
        >
          {saved.map((image) => {
            const visibleIndex = kept.findIndex((item) => item.id === image.id);
            const marked = removeIds.has(image.id);
            const index = marked ? -1 : visibleIndex;
            return (
              <PhotoTile
                key={image.id}
                src={image.imageUrl}
                alt={image.alt || "Puzzle"}
                index={index}
                isCover={!marked && index === 0}
                markedRemove={marked}
                onHover={() => setActiveId(image.id)}
                onLeave={() => setActiveId(null)}
                onMoveLeft={!marked && index > 0 ? () => moveSaved(image.id, -1) : undefined}
                onMoveRight={!marked && index >= 0 && index < kept.length - 1 ? () => moveSaved(image.id, 1) : undefined}
                onRemove={() => toggleRemove(image.id)}
                removeLabel={marked ? "Keep" : "Remove"}
              >
                <input type="hidden" name={`imageSort_${image.id}`} value={marked ? 999 : Math.max(0, index)} />
                <input
                  name={`imageAlt_${image.id}`}
                  defaultValue={image.alt || defaultAlt}
                  placeholder={defaultAlt || "Alt text (optional)"}
                  className="w-full rounded-lg border border-neutral-200 bg-white/95 px-2 py-1 text-[11px] text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-[#c9a227]"
                  onClick={(event) => event.stopPropagation()}
                />
                {marked ? <input type="hidden" name="removeImage" value={image.id} /> : null}
              </PhotoTile>
            );
          })}
        </GalleryStrip>
      ) : null}

      {!total ? (
        <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Add at least one sharp product photo before publish.
        </p>
      ) : null}
    </div>
  );
}

function GalleryStrip({
  title,
  titleClass,
  hint,
  children,
}: {
  title: string;
  titleClass?: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className={cn("text-[11px] font-bold uppercase tracking-[0.14em]", titleClass)}>{title}</p>
        <p className="text-[11px] text-neutral-500">{hint}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">{children}</div>
    </div>
  );
}

function PhotoTile({
  src,
  alt,
  index,
  isCover,
  markedRemove,
  onHover,
  onLeave,
  onMoveLeft,
  onMoveRight,
  onRemove,
  removeLabel = "Remove",
  children,
}: {
  src: string;
  alt: string;
  index: number;
  isCover?: boolean;
  markedRemove?: boolean;
  onHover?: () => void;
  onLeave?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "group overflow-hidden rounded-lg border bg-white",
        markedRemove
          ? "border-rose-300 opacity-50"
          : isCover
            ? "border-[#c9a227] ring-1 ring-[#c9a227]/30"
            : "border-neutral-200",
      )}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <div className="relative aspect-square bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="h-full w-full object-cover" />
        {isCover ? (
          <span className="absolute left-1 top-1 rounded bg-[#1c1f26]/90 px-1.5 py-px text-[9px] font-bold uppercase text-[#e4c65a]">
            Cover
          </span>
        ) : markedRemove ? (
          <span className="absolute left-1 top-1 rounded bg-rose-600 px-1.5 py-px text-[9px] font-bold text-white">Del</span>
        ) : (
          <span className="absolute left-1 top-1 rounded bg-black/55 px-1.5 py-px text-[9px] font-semibold text-white">
            {index + 1}
          </span>
        )}
      </div>
      {children ? <div className="hidden border-t border-neutral-100 px-1.5 py-1 sm:block">{children}</div> : null}
      <div className="flex items-center gap-0.5 border-t border-neutral-100 px-1 py-1">
        <button type="button" className="grid h-6 w-6 place-items-center rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-30" disabled={!onMoveLeft} onClick={onMoveLeft} aria-label="Move earlier">
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
        <button type="button" className="grid h-6 w-6 place-items-center rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-30" disabled={!onMoveRight} onClick={onMoveRight} aria-label="Move later">
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          className={cn("ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold", markedRemove ? "text-emerald-700" : "text-rose-700")}
        >
          {removeLabel}
        </button>
      </div>
    </article>
  );
}

function findUrl(id: string, previews: PreviewItem[], existing: ExistingImage[]) {
  return previews.find((item) => item.id === id)?.url || existing.find((item) => item.id === id)?.imageUrl || "";
}
