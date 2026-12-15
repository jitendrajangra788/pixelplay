"use client";

import { useEffect, useRef, useState } from "react";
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

function imageHtml(url: string, alt = "") {
  return `<figure class="rich-media"><img src="${url}" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy" /></figure><p></p>`;
}

function fileVideoHtml(url: string) {
  return `<figure class="rich-media rich-video"><video src="${url}" controls playsinline preload="metadata"></video></figure><p></p>`;
}

function embedVideoHtml(embedUrl: string, title = "Video") {
  return `<figure class="rich-media rich-video"><div class="rich-video-frame"><iframe src="${embedUrl}" title="${title.replace(/"/g, "&quot;")}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></figure><p></p>`;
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

  async function uploadFile(file: File, kind: "image" | "video") {
    setBusy(kind);
    setStatus(kind === "image" ? "Uploading photo…" : "Uploading video…");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("kind", kind);
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const data = (await response.json()) as { ok?: boolean; url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Upload failed.");
      }
      if (kind === "image") {
        insertHtml(imageHtml(data.url, file.name.replace(/\.[^.]+$/, "")));
        setStatus("Photo inserted.");
      } else {
        insertHtml(fileVideoHtml(data.url));
        setStatus("Video inserted.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      setStatus(message);
      window.alert(message);
    } finally {
      setBusy(null);
      window.setTimeout(() => setStatus(""), 2500);
    }
  }

  function onPickImage(files: FileList | null) {
    const file = files?.[0];
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (!file) return;
    void uploadFile(file, "image");
  }

  function onPickVideo(files: FileList | null) {
    const file = files?.[0];
    if (videoInputRef.current) videoInputRef.current.value = "";
    if (!file) return;
    void uploadFile(file, "video");
  }

  function addImageUrl() {
    const url = window.prompt("Image URL (https://… or leave blank to upload a file)");
    if (url === null) return;
    if (!url.trim()) {
      imageInputRef.current?.click();
      return;
    }
    if (!/^https?:\/\//i.test(url) && !url.startsWith("/uploads/") && !url.startsWith("/media/")) {
      window.alert("Use https://… or an uploaded /uploads/… path.");
      return;
    }
    insertHtml(imageHtml(url.trim()));
    setStatus("Photo inserted.");
    window.setTimeout(() => setStatus(""), 2000);
  }

  function addVideo() {
    const choice = window.prompt(
      "Paste YouTube / Vimeo / MP4 URL.\nOr leave blank to upload an MP4 / WEBM / MOV (max 20MB).",
    );
    if (choice === null) return;
    if (!choice.trim()) {
      videoInputRef.current?.click();
      return;
    }
    const parsed = parseVideo(choice.trim());
    if (!parsed) {
      window.alert("Use a YouTube, Vimeo, or direct video URL — or leave blank to upload a file.");
      return;
    }
    if (parsed.provider === "file") {
      insertHtml(fileVideoHtml(parsed.embedUrl));
    } else {
      insertHtml(embedVideoHtml(parsed.embedUrl, parsed.provider === "youtube" ? "YouTube video" : "Vimeo video"));
    }
    setStatus("Video inserted.");
    window.setTimeout(() => setStatus(""), 2000);
  }

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
        <span className={labelClass}>{label}</span>
        {status || busy ? (
          <span className={cn("text-[11px]", busy ? "text-[#8f7320]" : "text-emerald-700")}>{status || "Working…"}</span>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap gap-1.5 border-b border-neutral-100 bg-[#faf9f6] px-2.5 py-2">
          {commands.map((item) => (
            <button
              key={item.label}
              type="button"
              title={item.title ?? item.label}
              className={adminToolbarButtonClass}
              onClick={() => apply(item.command, item.value)}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-0.5 hidden h-6 w-px bg-neutral-200 sm:inline-block" aria-hidden />
          <button type="button" className={adminToolbarButtonClass} onClick={addLink} title="Insert link">
            Link
          </button>
          <button
            type="button"
            className={cn(adminToolbarButtonClass, "border-[#c9a227]/60 bg-[#fffbeb] font-semibold text-[#8f7320]")}
            onClick={addImageUrl}
            disabled={busy === "image"}
            title="Upload photo or paste image URL"
          >
            {busy === "image" ? "…" : "Photo"}
          </button>
          <button
            type="button"
            className={cn(adminToolbarButtonClass, "border-[#c9a227]/60 bg-[#fffbeb] font-semibold text-[#8f7320]")}
            onClick={addVideo}
            disabled={busy === "video"}
            title="YouTube / Vimeo link or upload MP4"
          >
            {busy === "video" ? "…" : "Video"}
          </button>
          <button type="button" className={adminToolbarButtonClass} onClick={() => apply("removeFormat")} title="Clear formatting">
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

      <input type="hidden" name={name} value={html} />
      {hint && !error ? <p className="mt-1.5 text-xs text-neutral-500">{hint}</p> : null}
      <FieldError message={error} />
    </div>
  );
}
