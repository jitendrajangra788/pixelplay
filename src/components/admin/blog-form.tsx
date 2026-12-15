"use client";

import { useActionState, useMemo, useState } from "react";
import { createBlog, updateBlog } from "@/lib/actions/blogs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";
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
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard
          title="1. Post content"
          description="Title = page H1. Body me H2/H3, Photo, Video buttons se media insert karo."
          tone="accent"
        >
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
            minHeightClass="min-h-[18rem]"
            hint="Toolbar → Photo (upload / URL) · Video (YouTube, Vimeo, or MP4 upload). Title already is H1."
          />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <SelectField label="Category" name="categoryId" defaultValue={blog?.categoryId ?? ""} error={errors.categoryId} required>
              <option value="">Select…</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </SelectField>
            <ImageField
              label="Featured image (card / social)"
              current={blog?.featuredImage}
              error={errors.image}
              required={!blog?.featuredImage}
            />
          </div>
        </AdminFormCard>

        <AdminFormCard title="2. SEO" description="Google title & snippet — Fill from title if empty.">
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

        <AdminFormCard title="3. Publish">
          <TextField
            label="Schedule (optional)"
            name="publishAt"
            type="datetime-local"
            defaultValue={toDatetimeLocalValue(blog?.publishAt)}
            error={errors.publishAt}
            hint="Future + Published = schedule"
          />
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="Featured on blog list" name="featured" defaultChecked={blog?.featured ?? false} />
            <CheckField label="Published (live on /blog)" name="published" defaultChecked={blog?.published ?? true} />
          </div>
          <SubmitButton>{blog ? "Save post" : "Publish post"}</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}
