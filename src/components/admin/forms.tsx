"use client";

import { useActionState } from "react";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import { createPhotos, updatePhoto } from "@/lib/actions/photos";
import { updateSeo } from "@/lib/actions/settings";
import { createVideo, updateVideo } from "@/lib/actions/videos";
import { initialState } from "@/lib/action-state";
import type { Setting } from "@prisma/client";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { LinkFields } from "@/components/admin/link-fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { PRODUCTION_SITE_URL } from "@/lib/utils";

export { BlogForm } from "@/components/admin/blog-form";
export { FaqForm } from "@/components/admin/faq-form";
export { WebsiteForm } from "@/components/admin/website-form";

type Option = { id: string; name: string };

function CategoryOptions({ categories }: { categories: Option[] }) {
  return (
    <>
      <option value="">Select a category</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </>
  );
}

export function CategoryForm({
  category,
  parents = [],
}: {
  category?: {
    id: string;
    name: string;
    description: string;
    coverImage: string;
    bannerImage?: string;
    icon?: string;
    parentId?: string | null;
    seoTitle: string;
    seoDescription: string;
    focusKeyword?: string;
    featured?: boolean;
    showOnHome?: boolean;
    active: boolean;
    links: { title: string; url: string }[];
  };
  parents?: Option[];
}) {
  const [state, action] = useActionState(category ? updateCategory : createCategory, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Basics"
            description="Name appears on the shop. Leave parent empty for a top-level shelf."
            tone="accent"
          >
            <TextField label="Name" name="name" defaultValue={category?.name} error={errors.name} required />
            <TextArea
              label="Short description"
              name="description"
              rows={3}
              defaultValue={category?.description}
              error={errors.description}
              required
            />
            <SelectField label="Parent category" name="parentId" defaultValue={category?.parentId ?? ""} error={errors.parentId}>
              <option value="">None (top level)</option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.name}
                </option>
              ))}
            </SelectField>
          </AdminFormCard>

          <AdminFormCard title="Images" description="Cover is optional — the shop uses a default when blank.">
            <div className="grid gap-3 sm:grid-cols-2">
              <ImageField label="Cover image" current={category?.coverImage} error={errors.image} />
              <ImageField label="Banner image" name="banner" current={category?.bannerImage} error={errors.banner} />
            </div>
            <TextField label="Icon (emoji / short)" name="icon" defaultValue={category?.icon} maxLength={24} />
          </AdminFormCard>

          <AdminFormCard title="SEO & links" description="Optional search metadata and related links.">
            <TextField label="SEO title" name="seoTitle" defaultValue={category?.seoTitle} error={errors.seoTitle} maxLength={70} />
            <TextArea
              label="SEO description"
              name="seoDescription"
              rows={2}
              defaultValue={category?.seoDescription}
              error={errors.seoDescription}
              maxLength={160}
            />
            <TextField
              label="Focus keyword"
              name="focusKeyword"
              defaultValue={category?.focusKeyword}
              error={errors.focusKeyword}
              maxLength={80}
            />
            <LinkFields links={category?.links ?? []} error={errors.links} />
          </AdminFormCard>
        </AdminFormMain>

        <AdminFormAside>
          <AdminFormCard title="Visibility" description="Control where this category appears.">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Active on shop" name="active" defaultChecked={category?.active ?? true} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured" name="featured" defaultChecked={category?.featured ?? false} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Show on homepage" name="showOnHome" defaultChecked={category?.showOnHome ?? false} />
              </div>
            </div>
            <p className="text-[11px] leading-5 text-neutral-500">Inactive categories stay hidden on the public shop and filters.</p>
          </AdminFormCard>
          <AdminFormCard title="Save">
            <SubmitButton>{category ? "Save category" : "Create category"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}

export function VideoForm({
  categories,
  video,
}: {
  categories: Option[];
  video?: {
    id: string;
    title: string;
    videoUrl: string;
    description: string;
    thumbnail: string;
    categoryId: string;
    featured: boolean;
    published: boolean;
    seoTitle: string;
    seoDescription: string;
    focusKeyword: string;
    sortOrder: number;
  };
}) {
  const [state, action] = useActionState(video ? updateVideo : createVideo, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      {video ? <input type="hidden" name="id" value={video.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Video"
            description="YouTube or Vimeo links work best. Leave thumbnail empty to use the YouTube poster."
            tone="accent"
          >
            <TextField label="Title" name="title" defaultValue={video?.title} error={errors.title} required />
            <TextField
              label="Video URL"
              name="videoUrl"
              defaultValue={video?.videoUrl}
              error={errors.videoUrl}
              placeholder="https://youtube.com/…"
              required
            />
            <TextArea label="Description" name="description" rows={3} defaultValue={video?.description} error={errors.description} required />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <SelectField label="Category" name="categoryId" defaultValue={video?.categoryId ?? ""} error={errors.categoryId} required>
                <CategoryOptions categories={categories} />
              </SelectField>
              <TextField label="Sort order" name="sortOrder" type="number" min={0} defaultValue={video?.sortOrder ?? 0} error={errors.sortOrder} />
            </div>
            <ImageField label="Thumbnail (optional)" current={video?.thumbnail} error={errors.image} />
          </AdminFormCard>
          <AdminFormCard title="SEO" description="Optional search metadata.">
            <TextField label="SEO title" name="seoTitle" defaultValue={video?.seoTitle} error={errors.seoTitle} maxLength={70} />
            <TextArea
              label="SEO description"
              name="seoDescription"
              rows={2}
              defaultValue={video?.seoDescription}
              error={errors.seoDescription}
              maxLength={160}
            />
            <TextField label="Focus keyword" name="focusKeyword" defaultValue={video?.focusKeyword} error={errors.focusKeyword} />
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Publish">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Published" name="published" defaultChecked={video?.published ?? false} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured" name="featured" defaultChecked={video?.featured ?? false} />
              </div>
            </div>
            <SubmitButton>{video ? "Save video" : "Create video"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}

export function PhotoUploadForm({ categories }: { categories: Option[] }) {
  const [state, action] = useActionState(createPhotos, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Upload photos"
            description="Multi-select is supported. The same title is applied to each file (Name 1, Name 2…)."
            tone="accent"
          >
            <TextField label="Title" name="title" error={errors.title} required />
            <TextArea label="Description" name="description" rows={2} error={errors.description} />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <SelectField label="Category" name="categoryId" defaultValue="" error={errors.categoryId} required>
                <CategoryOptions categories={categories} />
              </SelectField>
              <TextField label="Sort start" name="sortOrder" type="number" min={0} defaultValue={0} error={errors.sortOrder} />
            </div>
            <ImageField label="Images" name="images" multiple required error={errors.images} />
            <p className="text-[11px] text-neutral-500">Max 12 images. Files are stored as WebP for the gallery.</p>
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Publish">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Published" name="published" defaultChecked />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured" name="featured" defaultChecked={false} />
              </div>
            </div>
            <SubmitButton>Upload photos</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}

export function PhotoEditForm({
  categories,
  photo,
}: {
  categories: Option[];
  photo: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
    categoryId: string;
    featured: boolean;
    published: boolean;
    sortOrder: number;
  };
}) {
  const [state, action] = useActionState(updatePhoto, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      <input type="hidden" name="id" value={photo.id} />
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard title="Photo details" tone="accent">
            <TextField label="Title" name="title" defaultValue={photo.title} error={errors.title} required />
            <TextArea label="Description" name="description" rows={2} defaultValue={photo.description} error={errors.description} />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <SelectField label="Category" name="categoryId" defaultValue={photo.categoryId} error={errors.categoryId} required>
                <CategoryOptions categories={categories} />
              </SelectField>
              <TextField label="Sort order" name="sortOrder" type="number" min={0} defaultValue={photo.sortOrder} error={errors.sortOrder} />
            </div>
            <ImageField label="Replace image" current={photo.imageUrl} error={errors.image} />
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Publish">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Published" name="published" defaultChecked={photo.published} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured" name="featured" defaultChecked={photo.featured} />
              </div>
            </div>
            <SubmitButton>Save photo</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}

export function SeoForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateSeo, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      {saved ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
          SEO settings saved. Defaults apply on the next storefront load.
        </p>
      ) : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Default SEO"
            description="Used on pages without their own title or meta description — connected to every public route."
            tone="accent"
          >
            <TextField label="Default SEO title" name="seoTitle" defaultValue={settings.seoTitle} error={errors.seoTitle} maxLength={70} />
            <TextArea
              label="Default meta description"
              name="seoDescription"
              rows={3}
              defaultValue={settings.seoDescription}
              error={errors.seoDescription}
              maxLength={160}
            />
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Search preview">
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-[#fafafa]">
              <div className="space-y-1 px-3.5 py-3">
                <p className="truncate text-sm text-[#1a0dab]">{settings.seoTitle || settings.siteName || "Page title"}</p>
                <p className="truncate text-xs text-emerald-700">
                  {process.env.NEXT_PUBLIC_SITE_URL || PRODUCTION_SITE_URL}
                </p>
                <p className="line-clamp-2 text-xs text-neutral-500">{settings.seoDescription || "Meta description preview…"}</p>
              </div>
            </div>
            <SubmitButton>Save SEO</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
