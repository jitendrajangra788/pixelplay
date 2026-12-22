"use client";

import { useActionState, useMemo, useState } from "react";
import { createBlog, updateBlog } from "@/lib/actions/blogs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, MobileSaveBar, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { RichTextEditor } from "@/components/admin/rich-text";
import { toDatetimeLocalValue } from "@/lib/content-visibility";

type Option = { id: string; name: string };

type BlogValues = {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  categoryId: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  featured: boolean;
  published: boolean;
  publishAt: Date | null;
};

function clip(value: string, max: number) {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

export function BlogForm({ categories, blog }: { categories: Option[]; blog?: BlogValues }) {
  const [state, action] = useActionState(blog ? updateBlog : createBlog, initialState);
  const errors = state.fieldErrors ?? {};
  const [title, setTitle] = useState(blog?.title ?? "");
  const [excerpt, setExcerpt] = useState(blog?.excerpt ?? "");
  const [seoTitle, setSeoTitle] = useState(blog?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(blog?.seoDescription ?? "");
  const [focusKeyword, setFocusKeyword] = useState(blog?.focusKeyword ?? "");

  const previewTitle = clip(seoTitle || title || "Post title", 60);
  const previewDescription = clip(seoDescription || excerpt || "Meta description appears here in search results.", 155);
  const slugHint = useMemo(() => {
    const base = (title || "new-post")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    return base || "new-post";
  }, [title]);

  function fillSeoFromContent() {
    if (title.trim()) setSeoTitle(clip(title, 60));
    if (excerpt.trim()) setSeoDescription(clip(excerpt, 155));
    else if (title.trim()) setSeoDescription(clip(`Read ${title.trim()} on A3 IQ Puzzle.`, 155));
    if (title.trim() && !focusKeyword.trim()) {
      setFocusKeyword(title.trim().split(/\s+/).slice(0, 3).join(" ").toLowerCase());
    }
  }

  return (
    <form action={action}>
      {blog ? <input type="hidden" name="id" value={blog.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Post content"
            description="Title is the page H1. Use Photo / Video in the toolbar to embed media in the body."
            tone="accent"
          >
            <div className="rounded-xl border border-[#e8d48a]/60 bg-[#fffbeb] px-3.5 py-2.5 text-xs leading-5 text-neutral-700">
              <span className="font-semibold text-[#8f7320]">Media:</span>{" "}
              <span className="font-semibold">Photo</span> opens a file picker, then crop / adjust / filters before insert.{" "}
              <span className="font-semibold">Video</span> uploads an MP4 / WEBM / MOV. Use{" "}
              <span className="font-semibold">YT link</span> for YouTube or Vimeo.
            </div>
            <TextField
              label="Title"
              name="title"
              value={title}
              onChange={(event) => {
                const next = event.target.value;
                setTitle(next);
                if (!seoTitle.trim()) setSeoTitle(clip(next, 60));
              }}
              error={errors.title}
              required
              maxLength={160}
              placeholder="e.g. How to start Digit Flow"
            />
            <TextArea
              label="Short excerpt"
              name="excerpt"
              rows={2}
              value={excerpt}
              onChange={(event) => {
                const next = event.target.value;
                setExcerpt(next);
                if (!seoDescription.trim()) setSeoDescription(clip(next, 155));
              }}
              error={errors.excerpt}
              required
              maxLength={240}
              placeholder="One or two lines under the title on /blog"
            />
            <RichTextEditor
              defaultValue={blog?.content}
              error={errors.content}
              minHeightClass="min-h-[22rem]"
              hint="Toolbar → Photo (file + edit) or Video (file upload). YT link for YouTube / Vimeo."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField label="Category" name="categoryId" defaultValue={blog?.categoryId ?? ""} error={errors.categoryId} required>
                <option value="">Select…</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </SelectField>
              <ImageField
                label="Cover image (list card / social share)"
                current={blog?.featuredImage}
                error={errors.image}
                required={!blog?.featuredImage}
              />
            </div>
          </AdminFormCard>

          <AdminFormCard title="SEO" description="Google title & snippet — use Fill from title if empty.">
            <button
              type="button"
              onClick={fillSeoFromContent}
              className="justify-self-start rounded-full border border-neutral-200 px-3 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#c9a227]"
            >
              Fill from title
            </button>
            <div className="rounded-lg border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
              <p className="truncate text-sm text-[#1a0dab]">{previewTitle}</p>
              <p className="truncate text-[10px] text-emerald-700">/blog/{slugHint}</p>
              <p className="mt-0.5 text-xs leading-4 text-neutral-600">{previewDescription}</p>
            </div>
            <TextField
              label="SEO title"
              name="seoTitle"
              value={seoTitle}
              onChange={(event) => setSeoTitle(event.target.value)}
              error={errors.seoTitle}
              maxLength={70}
            />
            <TextArea
              label="Meta description"
              name="seoDescription"
              rows={2}
              value={seoDescription}
              onChange={(event) => setSeoDescription(event.target.value)}
              error={errors.seoDescription}
              maxLength={160}
            />
            <TextField
              label="Focus keyword"
              name="focusKeyword"
              value={focusKeyword}
              onChange={(event) => setFocusKeyword(event.target.value)}
              error={errors.focusKeyword}
              maxLength={80}
            />
          </AdminFormCard>
        </AdminFormMain>

        <AdminFormAside>
          <AdminFormCard title="Publish">
            <TextField
              label="Schedule (optional)"
              name="publishAt"
              type="datetime-local"
              defaultValue={toDatetimeLocalValue(blog?.publishAt)}
              error={errors.publishAt}
              hint="Future date + Published = scheduled go-live"
            />
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured on blog list" name="featured" defaultChecked={blog?.featured ?? false} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Published (live on /blog)" name="published" defaultChecked={blog?.published ?? true} />
              </div>
            </div>
            <SubmitButton>{blog ? "Save post" : "Publish post"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
      <MobileSaveBar>{blog ? "Save post" : "Publish post"}</MobileSaveBar>
    </form>
  );
}
