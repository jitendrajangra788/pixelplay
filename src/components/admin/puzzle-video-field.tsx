"use client";

import { useMemo, useState } from "react";
import { FieldError } from "@/components/admin/fields";
import { parseVideo } from "@/lib/video";
import { cn } from "@/lib/utils";

export function PuzzleVideoField({
  defaultUrl = "",
  error,
}: {
  defaultUrl?: string;
  error?: string;
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [fileName, setFileName] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [removeCurrent, setRemoveCurrent] = useState(false);

  const parsed = useMemo(() => (url.trim() ? parseVideo(url.trim()) : null), [url]);
  const showExisting = Boolean(defaultUrl) && !removeCurrent && !fileName && !localPreview;
  const hasPreview = Boolean(localPreview || (showExisting && parsed) || (url.trim() && parsed));

  return (
    <div className="rounded-xl border border-neutral-200 bg-[#faf9f6] p-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-neutral-800">
          Product video <span className="font-normal text-neutral-500">· optional</span>
        </p>
        {(fileName || url || defaultUrl) && !removeCurrent ? (
          <span className="rounded-full bg-[#1c1f26] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#e4c65a]">
            {fileName ? "File" : parsed?.provider || "Link"}
          </span>
        ) : null}
      </div>

      <div className={cn("grid gap-2", hasPreview ? "sm:grid-cols-2" : "")}>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-3 py-3 text-center hover:border-[#c9a227]/70">
          <span className="text-[11px] font-semibold text-neutral-900">Upload MP4 / WEBM</span>
          <span className="mt-0.5 text-[10px] text-neutral-500">max 20MB</span>
          {fileName ? <span className="mt-1 max-w-full truncate text-[10px] text-emerald-700">{fileName}</span> : null}
          <input
            name="productVideo"
            type="file"
            accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                setFileName("");
                if (localPreview) URL.revokeObjectURL(localPreview);
                setLocalPreview(null);
                return;
              }
              setRemoveCurrent(false);
              setUrl("");
              setFileName(file.name);
              if (localPreview) URL.revokeObjectURL(localPreview);
              setLocalPreview(URL.createObjectURL(file));
            }}
          />
        </label>

        {hasPreview ? (
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-[#0c0a08]">
            {localPreview ? (
              <video src={localPreview} controls className="aspect-video w-full object-cover" />
            ) : showExisting && parsed?.provider === "file" ? (
              <video src={parsed.embedUrl} controls className="aspect-video w-full object-cover" />
            ) : parsed ? (
              parsed.provider === "file" ? (
                <video src={parsed.embedUrl} controls className="aspect-video w-full object-cover" />
              ) : (
                <iframe title="Product video preview" src={parsed.embedUrl} className="aspect-video w-full" allowFullScreen />
              )
            ) : null}
          </div>
        ) : null}
      </div>

      <label className="mt-2 block">
        <span className="mb-1 block text-[11px] font-medium text-neutral-600">Or YouTube / Vimeo link</span>
        <input
          name="productVideoUrl"
          value={removeCurrent ? "" : url}
          onChange={(event) => {
            setRemoveCurrent(false);
            setUrl(event.target.value);
          }}
          placeholder="https://youtube.com/…"
          className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-[#c9a227]"
        />
      </label>

      {defaultUrl && !fileName ? (
        <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
          <input
            type="checkbox"
            name="removeProductVideo"
            value="true"
            checked={removeCurrent}
            onChange={(event) => {
              setRemoveCurrent(event.target.checked);
              if (event.target.checked) setUrl("");
              else setUrl(defaultUrl);
            }}
            className="accent-[#c9a227]"
          />
          Remove video on save
        </label>
      ) : null}

      <FieldError message={error} />
    </div>
  );
}
