"use client";

import { useActionState, useMemo, useState } from "react";
import { createBlog, updateBlog } from "@/lib/actions/blogs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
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
    if (!seoTitle.trim() && title.trim()) setSeoTitle(clip(title, 60));
    if (!seoDescription.trim() && excerpt.trim()) setSeoDescription(clip(excerpt, 155));
  }

  return (
    <form action={action} className="max-w-3xl space-y-6">
      {blog ? <input type="hidden" name="id" value={blog.id} /> : null}
      <FormStatus state={state} />

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">Content</h2>
          <p className="mt-1 text-xs text-neutral-500">
            The <strong>Title</strong> becomes the page <strong>H1</strong>. Use H2 / H3 in the article for sections.
          </p>
        </div>
        <TextField
          label="Title (H1 on the public page)"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.title}
          required
          maxLength={160}
          hint={`${title.trim().length}/160 · This is the only H1 on the post.`}
        />
        <TextArea
          label="Short description / excerpt"
          name="excerpt"
          rows={3}
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          error={errors.excerpt}
          required
          maxLength={240}
          hint={`${excerpt.trim().length}/240 · Shown under the title and used as fallback meta description.`}
        />
        <RichTextEditor
          defaultValue={blog?.content}
          error={errors.content}
          hint="Use H2 for main sections and H3 for sub-sections. Do not paste another H1 — the title already is H1."
        />
        <SelectField label="Category" name="categoryId" defaultValue={blog?.categoryId ?? ""} error={errors.categoryId} required>
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <ImageField label="Featured image" current={blog?.featuredImage} error={errors.image} required={!blog?.featuredImage} />
      </section>

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">SEO & meta</h2>
            <p className="mt-1 text-xs text-neutral-500">Search title, meta description, and focus keyword for Google / social.</p>
          </div>
          <button
            type="button"
            onClick={fillSeoFromContent}
            className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
          >
            Fill from title & excerpt
          </button>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-[#fafafa] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Search preview</p>
          <p className="mt-2 truncate text-lg text-[#1a0dab]">{previewTitle}</p>
          <p className="mt-0.5 truncate text-xs text-emerald-700">yoursite.com/blog/{slugHint}</p>
          <p className="mt-1 text-sm leading-5 text-neutral-600">{previewDescription}</p>
        </div>

        <TextField
          label="SEO title (meta title)"
          name="seoTitle"
          value={seoTitle}
          onChange={(event) => setSeoTitle(event.target.value)}
          error={errors.seoTitle}
          maxLength={70}
          hint={`${seoTitle.trim().length}/60 ideal · Browser tab & Google title. Leave blank to use the H1 title.`}
        />
        <TextArea
          label="Meta description"
          name="seoDescription"
          rows={3}
          value={seoDescription}
          onChange={(event) => setSeoDescription(event.target.value)}
          error={errors.seoDescription}
          maxLength={160}
          hint={`${seoDescription.trim().length}/155 ideal · Snippet under the search title.`}
        />
        <TextField
          label="Focus keyword"
          name="focusKeyword"
          value={focusKeyword}
          onChange={(event) => setFocusKeyword(event.target.value)}
          error={errors.focusKeyword}
          maxLength={80}
          hint="Primary phrase for this post (also used as meta keywords)."
          placeholder="wooden iq puzzle tips"
        />
      </section>

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-950">Publish</h2>
        <TextField
          label="Publish at (optional)"
          name="publishAt"
          type="datetime-local"
          defaultValue={toDatetimeLocalValue(blog?.publishAt)}
          error={errors.publishAt}
          hint="Future date + Published = scheduled. Empty = live as soon as Published is on."
        />
        <div className="flex flex-wrap gap-5">
          <CheckField label="Featured on blog list" name="featured" defaultChecked={blog?.featured ?? false} />
          <CheckField label="Published (live on /blog)" name="published" defaultChecked={blog?.published ?? true} />
        </div>
        <p className="text-xs text-neutral-500">
          Checklist: Title (H1) · Excerpt · Body with H2 sections · Category · Featured image · SEO meta · Published.
        </p>
        <SubmitButton>{blog ? "Save post" : "Create & publish post"}</SubmitButton>
      </section>
    </form>
  );
}
