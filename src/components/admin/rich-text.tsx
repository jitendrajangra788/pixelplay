"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { BlogImageEditor, type BlogImageApplyResult } from "@/components/admin/blog-image-editor";
import { FieldError } from "@/components/admin/fields";
import { adminToolbarButtonClass, labelClass } from "@/lib/styles";
import { parseVideo } from "@/lib/video";
import { cn } from "@/lib/utils";

const commands = [
  { label: "P", command: "formatBlock", value: "p", title: "Paragraph" },
  { label: "H2", command: "formatBlock", value: "h2", title: "Heading 2" },
  { label: "H3", command: "formatBlock", value: "h3", title: "Heading 3" },
  { label: "Bold", command: "bold" },
  { label: "Italic", command: "italic" },
  { label: "List", command: "insertUnorderedList" },
  { label: "Numbered", command: "insertOrderedList" },
  { label: "Quote", command: "formatBlock", value: "blockquote" },
];

function escapeAttr(value: string) {
  return value.replace(/"/g, "&quot;");
}

function imageHtml(url: string, alt = "", width = "100%") {
  const safeWidth = /^(40%|60%|80%|100%)$/.test(width) ? width : "100%";
  return `<figure class="rich-media" style="width:${safeWidth};max-width:100%;margin-left:auto;margin-right:auto"><img src="${url}" alt="${escapeAttr(alt)}" style="width:100%;height:auto;display:block" loading="lazy" /></figure><p></p>`;
}

function fileVideoHtml(url: string) {
  return `<figure class="rich-media rich-video"><video src="${url}" controls playsinline preload="metadata"></video></figure><p></p>`;
}

function embedVideoHtml(embedUrl: string, title = "Video") {
  return `<figure class="rich-media rich-video"><div class="rich-video-frame"><iframe src="${embedUrl}" title="${escapeAttr(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></figure><p></p>`;
}

export function RichTextEditor({
  name = "content",
  label = "Article body",
  defaultValue = "",
  error,
  hint,
  minHeightClass = "min-h-[16rem]",
}: {
  name?: string;
  label?: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  minHeightClass?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [busy, setBusy] = useState<"image" | "video" | null>(null);
  const [status, setStatus] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSource, setEditorSource] = useState<File | null>(null);
  const [videoLinkOpen, setVideoLinkOpen] = useState(false);
  useScrollLock(videoLinkOpen);
  const [videoLink, setVideoLink] = useState("");
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current || !ref.current) return;
    ref.current.innerHTML = defaultValue || "<p></p>";
    loaded.current = true;
  }, [defaultValue]);

  function sync() {
    setHtml(ref.current?.innerHTML ?? "");
  }

  function apply(command: string, value?: string) {
    ref.current?.focus();
    document.execCommand(command, false, value);
    sync();
  }

  function insertHtml(snippet: string) {
    ref.current?.focus();
    const ok = document.execCommand("insertHTML", false, snippet);
    if (!ok && ref.current) {
      ref.current.insertAdjacentHTML("beforeend", snippet);
    }
    sync();
  }

  function addLink() {
    const url = window.prompt("Link URL (https://…)");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      window.alert("Use an http or https link.");
      return;
    }
    apply("createLink", url);
  }

  async function uploadBlob(file: File | Blob, kind: "image" | "video", fileName: string) {
    setBusy(kind);
    setStatus(kind === "image" ? "Uploading photo…" : "Uploading video…");
    try {
      const body = new FormData();
      body.append("file", file, fileName);
      body.append("kind", kind);
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const data = (await response.json()) as { ok?: boolean; url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Upload failed.");
      }
      return data.url;
    } finally {
      setBusy(null);
    }
  }

  function onPickImage(files: FileList | null) {
    const file = files?.[0];
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      window.alert("Choose an image file (JPG, PNG, WebP, GIF, HEIC).");
      return;
    }
    setEditorSource(file);
    setEditorOpen(true);
  }

  function onPickVideo(files: FileList | null) {
    const file = files?.[0];
    if (videoInputRef.current) videoInputRef.current.value = "";
    if (!file) return;
    void (async () => {
      try {
        const url = await uploadBlob(file, "video", file.name);
        insertHtml(fileVideoHtml(url));
        setStatus("Video inserted.");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed.";
        setStatus(message);
        window.alert(message);
      } finally {
        window.setTimeout(() => setStatus(""), 2500);
      }
    })();
  }

  async function handleImageApply(result: BlogImageApplyResult) {
    try {
      const url = await uploadBlob(result.blob, "image", result.fileName);
      insertHtml(imageHtml(url, result.alt || result.fileName.replace(/\.[^.]+$/, ""), result.width));
      setEditorOpen(false);
      setEditorSource(null);
      setStatus("Photo inserted.");
      window.setTimeout(() => setStatus(""), 2500);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      setStatus(message);
      window.alert(message);
    }
  }

  function insertVideoLink() {
    const parsed = parseVideo(videoLink.trim());
    if (!parsed) {
      window.alert("Use a YouTube, Vimeo, or direct MP4 URL.");
      return;
    }
    if (parsed.provider === "file") {
      insertHtml(fileVideoHtml(parsed.embedUrl));
    } else {
      insertHtml(embedVideoHtml(parsed.embedUrl, parsed.provider === "youtube" ? "YouTube video" : "Vimeo video"));
    }
    setVideoLinkOpen(false);
    setVideoLink("");
    setStatus("Video inserted.");
    window.setTimeout(() => setStatus(""), 2000);
  }

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
        <span className={labelClass}>{label}</span>
        {status || busy ? (
          <span className={cn("text-[11px]", busy ? "text-[#8f7320]" : "text-emerald-700")}>{status || "Working…"}</span>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex gap-1.5 overflow-x-auto border-b border-neutral-100 bg-[#faf9f6] px-2.5 py-2 [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden">
          {commands.map((item) => (
            <button
              key={item.label}
              type="button"
              title={item.title ?? item.label}
              className={cn(adminToolbarButtonClass, "shrink-0")}
              onClick={() => apply(item.command, item.value)}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-0.5 hidden h-6 w-px shrink-0 bg-neutral-200 sm:inline-block" aria-hidden />
          <button type="button" className={cn(adminToolbarButtonClass, "shrink-0")} onClick={addLink} title="Insert link">
            Link
          </button>
          <button
            type="button"
            className={cn(adminToolbarButtonClass, "shrink-0 border-[#c9a227]/60 bg-[#fffbeb] font-semibold text-[#8f7320]")}
            onClick={() => imageInputRef.current?.click()}
            disabled={busy === "image" || editorOpen}
            title="Choose a photo file, then crop / edit before insert"
          >
            {busy === "image" ? "…" : "Photo"}
          </button>
          <button
            type="button"
            className={cn(adminToolbarButtonClass, "shrink-0 border-[#c9a227]/60 bg-[#fffbeb] font-semibold text-[#8f7320]")}
            onClick={() => videoInputRef.current?.click()}
            disabled={busy === "video"}
            title="Choose an MP4 / WEBM / MOV file"
          >
            {busy === "video" ? "…" : "Video"}
          </button>
          <button
            type="button"
            className={cn(adminToolbarButtonClass, "shrink-0")}
            onClick={() => {
              setVideoLink("");
              setVideoLinkOpen(true);
            }}
            disabled={busy === "video"}
            title="Paste YouTube or Vimeo link"
          >
            YT link
          </button>
          <button type="button" className={cn(adminToolbarButtonClass, "shrink-0")} onClick={() => apply("removeFormat")} title="Clear formatting">
            Clear
          </button>
        </div>

        <div
          ref={ref}
          className={cn("richtext editor px-3.5 py-3 outline-none", minHeightClass)}
          contentEditable
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          onInput={sync}
          onBlur={sync}
          onPaste={(event) => {
            event.preventDefault();
            const text = event.clipboardData.getData("text/plain");
            document.execCommand("insertText", false, text);
            sync();
          }}
        />
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
        className="hidden"
        onChange={(event) => onPickImage(event.target.files)}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.mov"
        className="hidden"
        onChange={(event) => onPickVideo(event.target.files)}
      />

      <BlogImageEditor
        open={editorOpen}
        source={editorSource}
        fileName={editorSource?.name || "blog-image.jpg"}
        onCancel={() => {
          setEditorOpen(false);
          setEditorSource(null);
        }}
        onApply={handleImageApply}
      />

      {videoLinkOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Paste video link">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl">
            <h3 className="font-[family-name:var(--font-syne)] text-base font-bold text-neutral-950">YouTube / Vimeo link</h3>
            <p className="mt-1 text-xs text-neutral-500">For uploaded files, use the Video button instead.</p>
            <input
              value={videoLink}
              onChange={(event) => setVideoLink(event.target.value)}
              placeholder="https://youtube.com/watch?v=…"
              className="mt-3 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#c9a227]"
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  insertVideoLink();
                }
              }}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700"
                onClick={() => {
                  setVideoLinkOpen(false);
                  setVideoLink("");
                }}
              >
                Cancel
              </button>
              <button type="button" className="rounded-full bg-[#1c1f26] px-3.5 py-1.5 text-xs font-semibold text-[#e8d48a]" onClick={insertVideoLink}>
                Insert
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <input type="hidden" name={name} value={html} />
      {hint && !error ? <p className="mt-1.5 text-xs text-neutral-500">{hint}</p> : null}
      <FieldError message={error} />
    </div>
  );
}
