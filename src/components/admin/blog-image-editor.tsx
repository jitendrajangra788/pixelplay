"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

const ASPECTS = [
  { id: "free", label: "Free", value: null as number | null },
  { id: "1", label: "1:1", value: 1 },
  { id: "4-3", label: "4:3", value: 4 / 3 },
  { id: "16-9", label: "16:9", value: 16 / 9 },
  { id: "3-4", label: "3:4", value: 3 / 4 },
  { id: "2-3", label: "2:3", value: 2 / 3 },
] as const;

const SIZES = [
  { id: "40%", label: "S" },
  { id: "60%", label: "M" },
  { id: "80%", label: "L" },
  { id: "100%", label: "Full" },
] as const;

const FILTERS = [
  { id: "original", label: "Original", css: "" },
  { id: "vivid", label: "Vivid", css: "saturate(1.4) contrast(1.12)" },
  { id: "soft", label: "Soft", css: "brightness(1.06) contrast(0.92) saturate(0.88)" },
  { id: "mono", label: "B&W", css: "grayscale(1) contrast(1.05)" },
  { id: "warm", label: "Warm", css: "sepia(0.28) saturate(1.15) brightness(1.03)" },
  { id: "cool", label: "Cool", css: "hue-rotate(195deg) saturate(0.92) brightness(1.02)" },
  { id: "fade", label: "Fade", css: "contrast(0.88) brightness(1.08) saturate(0.75)" },
  { id: "sharp", label: "Punch", css: "contrast(1.22) saturate(1.2) brightness(1.02)" },
] as const;

const TABS = [
  { id: "crop", label: "Crop" },
  { id: "adjust", label: "Adjust" },
  { id: "filters", label: "Filters" },
] as const;

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
const MIN_CROP = 48;

type CropBox = { x: number; y: number; w: number; h: number };
type TabId = (typeof TABS)[number]["id"];
type Handle = (typeof HANDLES)[number] | "move";

type LoadedImage = HTMLImageElement & { __objectUrl?: string };

export type BlogImageApplyResult = {
  blob: Blob;
  fileName: string;
  width: string;
  alt: string;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function loadImage(src: string) {
  return new Promise<LoadedImage>((resolve, reject) => {
    const img = new window.Image() as LoadedImage;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    if (!String(src).startsWith("blob:") && !String(src).startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.src = src;
  });
}

async function imageFromBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  img.__objectUrl = url;
  return img;
}

function fitContain(nw: number, nh: number, boxW: number, boxH: number) {
  const scale = Math.min(boxW / nw, boxH / nh, 1);
  const w = nw * scale;
  const h = nh * scale;
  return { w, h, x: (boxW - w) / 2, y: (boxH - h) / 2 };
}

function defaultCrop(naturalW: number, naturalH: number, aspect: number | null): CropBox {
  if (!aspect) return { x: 0, y: 0, w: naturalW, h: naturalH };
  let w = naturalW;
  let h = w / aspect;
  if (h > naturalH) {
    h = naturalH;
    w = h * aspect;
  }
  return { x: (naturalW - w) / 2, y: (naturalH - h) / 2, w, h };
}

function buildFilterCss({
  brightness,
  contrast,
  saturate,
  warmth,
  filterId,
}: {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  filterId: string;
}) {
  const preset = FILTERS.find((f) => f.id === filterId)?.css || "";
  const warmthCss =
    warmth === 0
      ? ""
      : warmth > 0
        ? `sepia(${(warmth / 100) * 0.45}) saturate(${1 + (warmth / 100) * 0.2})`
        : `hue-rotate(${Math.abs(warmth) * 1.8}deg) saturate(${1 - (Math.abs(warmth) / 100) * 0.15})`;
  return [`brightness(${brightness})`, `contrast(${contrast})`, `saturate(${saturate})`, warmthCss, preset]
    .filter(Boolean)
    .join(" ");
}

async function bakeTransform(sourceImg: LoadedImage, { rotate90 = 0, flipX = false, flipY = false } = {}) {
  let img = sourceImg;
  const turns = ((rotate90 % 4) + 4) % 4;
  for (let i = 0; i < turns; i += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalHeight;
    canvas.height = img.naturalWidth;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Rotate failed"))), "image/png");
    });
    if (img.__objectUrl) URL.revokeObjectURL(img.__objectUrl);
    img = await imageFromBlob(blob);
  }
  if (flipX || flipY) {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.translate(flipX ? canvas.width : 0, flipY ? canvas.height : 0);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Flip failed"))), "image/png");
    });
    if (img.__objectUrl) URL.revokeObjectURL(img.__objectUrl);
    img = await imageFromBlob(blob);
  }
  return img;
}

function resizeCrop(
  start: { crop: CropBox },
  handle: Handle,
  natX: number,
  natY: number,
  aspect: number | null,
  maxW: number,
  maxH: number,
): CropBox {
  let { x, y, w, h } = start.crop;
  const right = x + w;
  const bottom = y + h;

  if (handle.includes("e")) w = clamp(natX - x, MIN_CROP, maxW - x);
  if (handle.includes("s")) h = clamp(natY - y, MIN_CROP, maxH - y);
  if (handle.includes("w")) {
    const nx = clamp(natX, 0, right - MIN_CROP);
    w = right - nx;
    x = nx;
  }
  if (handle.includes("n")) {
    const ny = clamp(natY, 0, bottom - MIN_CROP);
    h = bottom - ny;
    y = ny;
  }

  if (aspect) {
    if (handle === "n" || handle === "s") {
      w = h * aspect;
      if (handle.includes("w") || x + w > maxW) x = clamp(right - w, 0, maxW - w);
      if (x + w > maxW) {
        w = maxW - x;
        h = w / aspect;
        if (handle.includes("n")) y = bottom - h;
      }
    } else if (handle === "e" || handle === "w") {
      h = w / aspect;
      if (handle.includes("n") || y + h > maxH) y = clamp(bottom - h, 0, maxH - h);
      if (y + h > maxH) {
        h = maxH - y;
        w = h * aspect;
        if (handle.includes("w")) x = right - w;
      }
    } else {
      h = w / aspect;
      if (handle.includes("n")) y = bottom - h;
      if (y < 0) {
        y = 0;
        h = bottom;
        w = h * aspect;
        if (handle.includes("w")) x = right - w;
      }
      if (y + h > maxH) {
        h = maxH - y;
        w = h * aspect;
        if (handle.includes("w")) x = right - w;
      }
      if (x < 0) {
        x = 0;
        w = right;
        h = w / aspect;
        if (handle.includes("n")) y = bottom - h;
      }
      if (x + w > maxW) {
        w = maxW - x;
        h = w / aspect;
        if (handle.includes("n")) y = bottom - h;
      }
    }
  }

  return {
    x: clamp(x, 0, maxW - MIN_CROP),
    y: clamp(y, 0, maxH - MIN_CROP),
    w: clamp(w, MIN_CROP, maxW),
    h: clamp(h, MIN_CROP, maxH),
  };
}

const chipClass = (active: boolean) =>
  cn(
    "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
    active ? "border-[#1c1f26] bg-[#1c1f26] text-[#e8d48a]" : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400",
  );

const handlePos: Record<(typeof HANDLES)[number], string> = {
  nw: "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize",
  n: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize",
  ne: "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize",
  e: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize",
  se: "right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize",
  s: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize",
  sw: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize",
  w: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize",
};

/** Crop / adjust / filter editor for blog photos (ported from skypc). */
export function BlogImageEditor({
  open,
  source,
  fileName = "blog-image.jpg",
  initialWidth = "100%",
  initialAlt = "",
  onCancel,
  onApply,
}: {
  open: boolean;
  source: File | Blob | string | null;
  fileName?: string;
  initialWidth?: string;
  initialAlt?: string;
  onCancel: () => void;
  onApply: (result: BlogImageApplyResult) => void | Promise<void>;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ mode: Handle; natX: number; natY: number; crop: CropBox } | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [img, setImg] = useState<LoadedImage | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<TabId>("crop");
  const [aspectId, setAspectId] = useState<(typeof ASPECTS)[number]["id"]>("free");
  const [zoom, setZoom] = useState(1);
  const [straighten, setStraighten] = useState(0);
  const [crop, setCrop] = useState<CropBox | null>(null);
  const [width, setWidth] = useState(initialWidth || "100%");
  const [alt, setAlt] = useState(initialAlt || "");
  const [quality, setQuality] = useState(0.92);
  const [stageSize, setStageSize] = useState({ w: 640, h: 420 });
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [saturate, setSaturate] = useState(1);
  const [warmth, setWarmth] = useState(0);
  const [filterId, setFilterId] = useState<(typeof FILTERS)[number]["id"]>("original");
  useScrollLock(open);

  const aspect = useMemo(() => ASPECTS.find((a) => a.id === aspectId)?.value ?? null, [aspectId]);
  const filterCss = useMemo(
    () => buildFilterCss({ brightness, contrast, saturate, warmth, filterId }),
    [brightness, contrast, saturate, warmth, filterId],
  );

  const [openedFor, setOpenedFor] = useState<{ source: typeof source; initialWidth: string; initialAlt: string } | null>(null);
  if (!open && openedFor) setOpenedFor(null);
  if (
    open &&
    (!openedFor || openedFor.source !== source || openedFor.initialWidth !== initialWidth || openedFor.initialAlt !== initialAlt)
  ) {
    setOpenedFor({ source, initialWidth, initialAlt });
    setError("");
    setTab("crop");
    setZoom(1);
    setStraighten(0);
    setAspectId("free");
    setWidth(initialWidth || "100%");
    setAlt(initialAlt || "");
    setImg(null);
    setCrop(null);
    setPreviewUrl("");
    setBrightness(1);
    setContrast(1);
    setSaturate(1);
    setWarmth(0);
    setFilterId("original");
    setQuality(0.92);
  }

  function chooseAspect(id: (typeof ASPECTS)[number]["id"]) {
    setAspectId(id);
    if (img) setCrop(defaultCrop(img.naturalWidth, img.naturalHeight, ASPECTS.find((a) => a.id === id)?.value ?? null));
  }

  useEffect(() => {
    if (!open) return undefined;
    const objectUrls: string[] = [];
    let cancelled = false;

    void (async () => {
      try {
        let src = "";
        if (source instanceof File || source instanceof Blob) {
          src = URL.createObjectURL(source);
          objectUrls.push(src);
        } else {
          src = String(source || "");
        }
        if (!src) throw new Error("No image selected");
        const loaded = await loadImage(src);
        if (cancelled) return;
        setPreviewUrl(src);
        setImg(loaded);
        setCrop(defaultCrop(loaded.naturalWidth, loaded.naturalHeight, null));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to open image");
      }
    })();

    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [open, source]);

  useEffect(() => {
    if (!open || !stageRef.current) return undefined;
    const el = stageRef.current;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      setStageSize({ w: Math.max(280, rect.width), h: Math.max(260, rect.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, img]);

  const layout = useMemo(() => {
    if (!img || !crop) return null;
    const fit = fitContain(img.naturalWidth, img.naturalHeight, stageSize.w - 28, stageSize.h - 28);
    const drawW = fit.w * zoom;
    const drawH = fit.h * zoom;
    const imgLeft = fit.x + fit.w / 2 - drawW / 2;
    const imgTop = fit.y + fit.h / 2 - drawH / 2;
    const scaleX = drawW / img.naturalWidth;
    const scaleY = drawH / img.naturalHeight;
    return {
      imgLeft,
      imgTop,
      drawW,
      drawH,
      scaleX,
      scaleY,
      cropBox: {
        left: imgLeft + crop.x * scaleX,
        top: imgTop + crop.y * scaleY,
        width: crop.w * scaleX,
        height: crop.h * scaleY,
      },
    };
  }, [img, crop, zoom, stageSize]);

  const updateCropFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!layout || !crop || !stageRef.current || !img) return;
      const rect = stageRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const natX = clamp((x - layout.imgLeft) / layout.scaleX, 0, img.naturalWidth);
      const natY = clamp((y - layout.imgTop) / layout.scaleY, 0, img.naturalHeight);
      const start = dragRef.current;
      if (!start) return;

      if (start.mode === "move") {
        const dx = natX - start.natX;
        const dy = natY - start.natY;
        setCrop({
          x: clamp(start.crop.x + dx, 0, img.naturalWidth - start.crop.w),
          y: clamp(start.crop.y + dy, 0, img.naturalHeight - start.crop.h),
          w: start.crop.w,
          h: start.crop.h,
        });
        return;
      }

      setCrop(resizeCrop(start, start.mode, natX, natY, aspect, img.naturalWidth, img.naturalHeight));
    },
    [layout, crop, aspect, img],
  );

  useEffect(() => {
    if (!open) return undefined;
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      updateCropFromPointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [open, updateCropFromPointer]);

  function beginDrag(e: React.PointerEvent, mode: Handle) {
    if (!layout || !crop || !img || !stageRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const natX = (x - layout.imgLeft) / layout.scaleX;
    const natY = (y - layout.imgTop) / layout.scaleY;
    dragRef.current = { mode, natX, natY, crop: { ...crop } };
  }

  async function applyBake(opts: { rotate90?: number; flipX?: boolean; flipY?: boolean }) {
    if (!img || busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await bakeTransform(img, opts);
      setImg(next);
      setPreviewUrl(next.src);
      setCrop(defaultCrop(next.naturalWidth, next.naturalHeight, aspect));
      setZoom(1);
      setStraighten(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transform failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleApply() {
    if (!img || !crop) return;
    setBusy(true);
    setError("");
    try {
      const angle = (straighten * Math.PI) / 180;
      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight;
      const cos = Math.abs(Math.cos(angle));
      const sin = Math.abs(Math.sin(angle));
      const rotW = Math.ceil(srcW * cos + srcH * sin);
      const rotH = Math.ceil(srcW * sin + srcH * cos);
      const rotCanvas = document.createElement("canvas");
      rotCanvas.width = Math.max(1, rotW);
      rotCanvas.height = Math.max(1, rotH);
      const rotCtx = rotCanvas.getContext("2d");
      if (!rotCtx) throw new Error("Canvas unavailable");
      rotCtx.translate(rotW / 2, rotH / 2);
      rotCtx.rotate(angle);
      rotCtx.filter = filterCss || "none";
      rotCtx.drawImage(img, -srcW / 2, -srcH / 2);
      rotCtx.filter = "none";

      const cx = crop.x + crop.w / 2 - srcW / 2;
      const cy = crop.y + crop.h / 2 - srcH / 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const rx = cx * c - cy * s;
      const ry = cx * s + cy * c;
      const outW = Math.max(1, Math.round(crop.w));
      const outH = Math.max(1, Math.round(crop.h));
      const sx = Math.round(rotW / 2 + rx - outW / 2);
      const sy = Math.round(rotH / 2 + ry - outH / 2);

      const out = document.createElement("canvas");
      out.width = outW;
      out.height = outH;
      const outCtx = out.getContext("2d");
      if (!outCtx) throw new Error("Canvas unavailable");
      outCtx.fillStyle = "#fff";
      outCtx.fillRect(0, 0, outW, outH);
      outCtx.drawImage(rotCanvas, sx, sy, outW, outH, 0, 0, outW, outH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not export image"))), "image/jpeg", clamp(quality, 0.6, 0.98));
      });
      const base = String(fileName || "blog-image").replace(/\.[^.]+$/, "") || "blog-image";
      await onApply({
        blob,
        fileName: `${base}-edited.jpg`,
        width,
        alt: alt.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save edited image");
    } finally {
      setBusy(false);
    }
  }

  const cropInfo = img && crop ? `${Math.round(crop.w)} × ${Math.round(crop.h)} px` : "—";
  const approxKb = img && crop ? Math.max(8, Math.round((crop.w * crop.h * 3 * quality) / 1024)) : 0;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label="Edit photo">
      <div className="flex max-h-[min(96dvh,920px)] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border border-neutral-200 bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold text-neutral-950">Edit photo</h2>
            <p className="mt-0.5 text-xs text-neutral-500">Crop, straighten, colour, filters — then insert into the article.</p>
          </div>
          <button type="button" className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400" onClick={onCancel} disabled={busy}>
            Close
          </button>
        </div>

        <div className="flex gap-1 border-b border-neutral-100 px-3 py-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                tab === item.id ? "bg-[#1c1f26] text-[#e8d48a]" : "text-neutral-600 hover:bg-neutral-50",
              )}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 gap-0 lg:grid-cols-[1.35fr_16rem]">
          <div className="flex min-h-0 flex-col border-b border-neutral-100 lg:border-b-0 lg:border-r">
            <div ref={stageRef} className="relative min-h-[260px] flex-1 overflow-hidden bg-[#111]" style={{ touchAction: "none" }}>
              {!img && !error ? <p className="absolute inset-0 grid place-items-center text-sm text-neutral-400">Loading image…</p> : null}
              {error ? <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-rose-300">{error}</p> : null}
              {img && layout ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl || img.src}
                    alt=""
                    draggable={false}
                    className="absolute max-w-none select-none"
                    style={{
                      width: layout.drawW,
                      height: layout.drawH,
                      left: layout.imgLeft,
                      top: layout.imgTop,
                      filter: filterCss || undefined,
                      transform: straighten ? `rotate(${straighten}deg)` : undefined,
                      transformOrigin: `${crop!.x * layout.scaleX + (crop!.w * layout.scaleX) / 2}px ${
                        crop!.y * layout.scaleY + (crop!.h * layout.scaleY) / 2
                      }px`,
                    }}
                  />
                  <div
                    className="absolute box-border border-2 border-[#e8d48a] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                    style={{
                      left: layout.cropBox.left,
                      top: layout.cropBox.top,
                      width: layout.cropBox.width,
                      height: layout.cropBox.height,
                    }}
                    onPointerDown={(e) => beginDrag(e, "move")}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          "linear-gradient(to right, transparent 33.3%, rgba(232,212,138,0.35) 33.3%, rgba(232,212,138,0.35) 33.6%, transparent 33.6%), linear-gradient(to right, transparent 66.6%, rgba(232,212,138,0.35) 66.6%, rgba(232,212,138,0.35) 66.9%, transparent 66.9%), linear-gradient(to bottom, transparent 33.3%, rgba(232,212,138,0.35) 33.3%, rgba(232,212,138,0.35) 33.6%, transparent 33.6%), linear-gradient(to bottom, transparent 66.6%, rgba(232,212,138,0.35) 66.6%, rgba(232,212,138,0.35) 66.9%, transparent 66.9%)",
                      }}
                    />
                    {HANDLES.map((h) => (
                      <span
                        key={h}
                        className={cn("absolute h-3 w-3 rounded-sm border border-[#1c1f26] bg-[#e8d48a]", handlePos[h])}
                        onPointerDown={(e) => beginDrag(e, h)}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3 border-t border-neutral-100 bg-[#fafafa] px-3 py-2 text-[11px] text-neutral-500">
              <span>{cropInfo}</span>
              <span>~{approxKb ? `${approxKb} KB` : "—"}</span>
              {img ? (
                <span>
                  Original {img.naturalWidth} × {img.naturalHeight}
                </span>
              ) : null}
            </div>
          </div>

          <aside className="max-h-[42vh] space-y-3 overflow-y-auto p-3 sm:p-4 lg:max-h-none">
            {tab === "crop" ? (
              <>
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Aspect</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECTS.map((item) => (
                      <button key={item.id} type="button" className={chipClass(aspectId === item.id)} onClick={() => chooseAspect(item.id)}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block text-xs font-medium text-neutral-700">
                  Zoom {Math.round(zoom * 100)}%
                  <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  Straighten {straighten > 0 ? `+${straighten}` : straighten}°
                  <input type="range" min={-45} max={45} step={1} value={straighten} onChange={(e) => setStraighten(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" className={chipClass(false)} disabled={busy || !img} onClick={() => void applyBake({ rotate90: 3 })}>
                    ↺ 90°
                  </button>
                  <button type="button" className={chipClass(false)} disabled={busy || !img} onClick={() => void applyBake({ rotate90: 1 })}>
                    ↻ 90°
                  </button>
                  <button type="button" className={chipClass(false)} disabled={busy || !img} onClick={() => void applyBake({ flipX: true })}>
                    ⇆ Flip
                  </button>
                  <button type="button" className={chipClass(false)} disabled={busy || !img} onClick={() => void applyBake({ flipY: true })}>
                    ⇅ Flip
                  </button>
                </div>
              </>
            ) : null}

            {tab === "adjust" ? (
              <>
                <label className="block text-xs font-medium text-neutral-700">
                  Brightness {Math.round(brightness * 100)}%
                  <input type="range" min={0.5} max={1.5} step={0.01} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  Contrast {Math.round(contrast * 100)}%
                  <input type="range" min={0.5} max={1.5} step={0.01} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  Saturation {Math.round(saturate * 100)}%
                  <input type="range" min={0} max={2} step={0.01} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  Warmth {warmth > 0 ? `+${warmth}` : warmth}
                  <input type="range" min={-50} max={50} step={1} value={warmth} onChange={(e) => setWarmth(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
                </label>
              </>
            ) : null}

            {tab === "filters" ? (
              <div className="grid grid-cols-2 gap-2">
                {FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={cn("overflow-hidden rounded-xl border text-left", filterId === item.id ? "border-[#c9a227] ring-1 ring-[#c9a227]/40" : "border-neutral-200")}
                    onClick={() => setFilterId(item.id)}
                  >
                    <span
                      className="block aspect-[4/3] bg-neutral-200 bg-cover bg-center"
                      style={{
                        backgroundImage: previewUrl ? `url(${previewUrl})` : undefined,
                        filter: buildFilterCss({ brightness: 1, contrast: 1, saturate: 1, warmth: 0, filterId: item.id }),
                      }}
                    />
                    <span className="block px-2 py-1.5 text-[11px] font-semibold text-neutral-800">{item.label}</span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="border-t border-neutral-100 pt-3">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Article size</p>
              <div className="flex flex-wrap gap-1.5">
                {SIZES.map((item) => (
                  <button key={item.id} type="button" className={chipClass(width === item.id)} onClick={() => setWidth(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs font-medium text-neutral-700">
              Export quality {Math.round(quality * 100)}%
              <input type="range" min={0.7} max={0.98} step={0.01} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-1 w-full accent-[#c9a227]" />
            </label>

            <label className="block text-xs font-medium text-neutral-700">
              Alt text
              <input
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Describe the photo"
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#c9a227]"
              />
            </label>
          </aside>
        </div>

        <div className="flex flex-col gap-2 border-t border-neutral-100 bg-[#fafafa] px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
          <button
            type="button"
            className="order-2 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:border-neutral-400 sm:order-1"
            disabled={busy || !img}
            onClick={() => {
              setBrightness(1);
              setContrast(1);
              setSaturate(1);
              setWarmth(0);
              setFilterId("original");
              setStraighten(0);
              setZoom(1);
              setAspectId("free");
              if (img) setCrop(defaultCrop(img.naturalWidth, img.naturalHeight, null));
            }}
          >
            Reset all
          </button>
          <div className="order-1 grid grid-cols-2 gap-2 sm:order-2 sm:flex sm:flex-wrap">
            <button type="button" className="rounded-full border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 sm:py-1.5" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="rounded-full bg-[#1c1f26] px-3.5 py-2 text-xs font-semibold text-[#e8d48a] disabled:opacity-60 sm:py-1.5"
              onClick={() => void handleApply()}
              disabled={busy || !img || !crop}
            >
              {busy ? "Saving…" : "Apply & insert"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
