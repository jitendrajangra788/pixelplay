"use client";

import { useEffect, useId, useState } from "react";
import { FieldError } from "@/components/admin/fields";

const MAX_IMAGES = 8;

type ExistingImage = { id: string; imageUrl: string; alt: string };

export function PuzzleImageField({
  existing = [],
  error,
}: {
  existing?: ExistingImage[];
  error?: string;
}) {
  const inputId = useId();
  const [previews, setPreviews] = useState<{ name: string; url: string }[]>([]);
  const keptCount = existing.length;
  const remaining = Math.max(0, MAX_IMAGES - keptCount);

  useEffect(() => {
    return () => {
      for (const preview of previews) URL.revokeObjectURL(preview.url);
    };
  }, [previews]);

  return (
    <div className="grid gap-3">
      <label htmlFor={inputId} className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-200">Product photos</span>
        <p className="mb-2 text-xs leading-5 text-slate-400">
          Upload multiple high-quality photos (PNG, JPG, WEBP, HEIC). Up to {MAX_IMAGES} total.
          {puzzleHint(keptCount, remaining)}
        </p>
        <input
          id={inputId}
          name="images"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
          multiple
          disabled={remaining === 0}
          className="w-full text-sm text-slate-200 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-white/15"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []).slice(0, remaining);
            setPreviews((prev) => {
              for (const item of prev) URL.revokeObjectURL(item.url);
              return files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
            });
          }}
        />
        <FieldError message={error} />
      </label>

      {previews.length ? (
        <div>
          <p className="mb-2 text-xs font-medium text-slate-300">
            New selection ({previews.length}) — optimized on save
          </p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {previews.map((preview) => (
              <div key={preview.url} className="overflow-hidden rounded-xl border border-emerald-400/30 bg-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview.url} alt={preview.name} className="aspect-square w-full object-contain" />
                <p className="truncate px-2 py-1 text-[10px] text-slate-400">{preview.name}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {existing.length ? (
        <div>
          <p className="mb-2 text-xs font-medium text-slate-300">Current photos ({existing.length})</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {existing.map((image, index) => (
              <label key={image.id} className="overflow-hidden rounded-xl border border-white/10 bg-black/20 text-xs text-slate-300">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.imageUrl} alt={image.alt} className="aspect-square w-full object-contain" />
                <span className="mt-1 flex items-center gap-2 px-2 pb-2">
                  <input type="checkbox" name="removeImage" value={image.id} />
                  Remove{index === 0 ? " (main)" : ""}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function puzzleHint(kept: number, remaining: number) {
  if (!kept && remaining) return ` You can add up to ${remaining} now.`;
  if (remaining === 0) return " Limit reached — remove one before adding more.";
  return ` ${kept} saved, ${remaining} more can be added.`;
}
