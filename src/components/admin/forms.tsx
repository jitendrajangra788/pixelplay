"use client";

import { useActionState } from "react";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import { createPhotos, updatePhoto } from "@/lib/actions/photos";
import { updateSeo, updateWebsite } from "@/lib/actions/settings";
import { createVideo, updateVideo } from "@/lib/actions/videos";
import { initialState } from "@/lib/action-state";
import type { Setting } from "@prisma/client";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { LinkFields } from "@/components/admin/link-fields";

export { BlogForm } from "@/components/admin/blog-form";
export { FaqForm } from "@/components/admin/faq-form";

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
    <form action={action} className="max-w-3xl space-y-5">
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <FormStatus state={state} />
      <TextField label="Name" name="name" defaultValue={category?.name} error={errors.name} required />
      <TextArea label="Description" name="description" rows={4} defaultValue={category?.description} error={errors.description} required />
      <SelectField label="Parent category" name="parentId" defaultValue={category?.parentId ?? ""} error={errors.parentId}>
        <option value="">None (top level)</option>
        {parents.map((parent) => (
          <option key={parent.id} value={parent.id}>
            {parent.name}
          </option>
        ))}
      </SelectField>
      <ImageField label="Cover image" current={category?.coverImage} error={errors.image} />
      <ImageField label="Banner image" name="banner" current={category?.bannerImage} error={errors.banner} />
      <TextField label="Icon (optional emoji or short label)" name="icon" defaultValue={category?.icon} maxLength={24} />
      <p className="text-xs text-muted">Optional cover on create — a default puzzle cover is used when empty.</p>
      <TextField label="SEO title" name="seoTitle" defaultValue={category?.seoTitle} error={errors.seoTitle} maxLength={70} />
      <TextArea label="SEO description" name="seoDescription" rows={3} defaultValue={category?.seoDescription} error={errors.seoDescription} maxLength={160} />
      <TextField label="Focus keyword" name="focusKeyword" defaultValue={category?.focusKeyword} error={errors.focusKeyword} maxLength={80} />
      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={category?.featured ?? false} />
        <CheckField label="Show on homepage" name="showOnHome" defaultChecked={category?.showOnHome ?? false} />
        <CheckField label="Active" name="active" defaultChecked={category?.active ?? true} />
      </div>
      <LinkFields links={category?.links ?? []} error={errors.links} />
      <SubmitButton>{category ? "Save category" : "Create category"}</SubmitButton>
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
    <form action={action} className="max-w-3xl space-y-5">
      {video ? <input type="hidden" name="id" value={video.id} /> : null}
      <FormStatus state={state} />
      <TextField label="Title" name="title" defaultValue={video?.title} error={errors.title} required />
      <TextField label="Video URL" name="videoUrl" defaultValue={video?.videoUrl} error={errors.videoUrl} placeholder="YouTube, Vimeo, or a direct video file" required />
      <TextArea label="Description" name="description" rows={4} defaultValue={video?.description} error={errors.description} required />
      <SelectField label="Category" name="categoryId" defaultValue={video?.categoryId ?? ""} error={errors.categoryId} required>
        <CategoryOptions categories={categories} />
      </SelectField>
      <ImageField label="Thumbnail" current={video?.thumbnail} error={errors.image} />
      <TextField label="Sort order" name="sortOrder" type="number" min={0} defaultValue={video?.sortOrder ?? 0} error={errors.sortOrder} />
      <TextField label="SEO title" name="seoTitle" defaultValue={video?.seoTitle} error={errors.seoTitle} maxLength={70} />
      <TextArea label="SEO description" name="seoDescription" rows={3} defaultValue={video?.seoDescription} error={errors.seoDescription} maxLength={160} />
      <TextField label="Focus keyword" name="focusKeyword" defaultValue={video?.focusKeyword} error={errors.focusKeyword} />
      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={video?.featured ?? false} />
        <CheckField label="Published" name="published" defaultChecked={video?.published ?? false} />
      </div>
      <p className="text-xs text-muted">Unpublished videos stay off the public site. Leave the thumbnail empty to use the YouTube image.</p>
      <SubmitButton>{video ? "Save video" : "Create video"}</SubmitButton>
    </form>
  );
}

export function PhotoUploadForm({ categories }: { categories: Option[] }) {
  const [state, action] = useActionState(createPhotos, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="max-w-3xl space-y-5">
      <FormStatus state={state} />
      <TextField label="Title" name="title" error={errors.title} required />
      <TextArea label="Description" name="description" rows={3} error={errors.description} />
      <SelectField label="Category" name="categoryId" defaultValue="" error={errors.categoryId} required>
        <CategoryOptions categories={categories} />
      </SelectField>
      <TextField label="Sort order start" name="sortOrder" type="number" min={0} defaultValue={0} error={errors.sortOrder} />
      <ImageField label="Images" name="images" multiple required error={errors.images} />
      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={false} />
        <CheckField label="Published" name="published" defaultChecked />
      </div>
      <p className="text-xs text-muted">Upload up to 12 images. Multiple files are titled “Name 1”, “Name 2”, and so on.</p>
      <SubmitButton>Upload photos</SubmitButton>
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
    <form action={action} className="max-w-3xl space-y-5">
      <input type="hidden" name="id" value={photo.id} />
      <FormStatus state={state} />
      <TextField label="Title" name="title" defaultValue={photo.title} error={errors.title} required />
      <TextArea label="Description" name="description" rows={3} defaultValue={photo.description} error={errors.description} />
      <SelectField label="Category" name="categoryId" defaultValue={photo.categoryId} error={errors.categoryId} required>
        <CategoryOptions categories={categories} />
      </SelectField>
      <TextField label="Sort order" name="sortOrder" type="number" min={0} defaultValue={photo.sortOrder} error={errors.sortOrder} />
      <ImageField label="Replace image" current={photo.imageUrl} error={errors.image} />
      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={photo.featured} />
        <CheckField label="Published" name="published" defaultChecked={photo.published} />
      </div>
      <SubmitButton>Save photo</SubmitButton>
    </form>
  );
}

export function WebsiteForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateWebsite, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="max-w-3xl space-y-5">
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          Website settings saved.
        </p>
      ) : null}
      <FormStatus state={state} />
      <TextField label="Site name" name="siteName" defaultValue={settings.siteName} error={errors.siteName} required />
      <TextField label="Tagline" name="tagline" defaultValue={settings.tagline} error={errors.tagline} required />
      <TextField label="Hero eyebrow" name="heroEyebrow" defaultValue={settings.heroEyebrow} error={errors.heroEyebrow} required />
      <TextField label="Hero title" name="heroTitle" defaultValue={settings.heroTitle} error={errors.heroTitle} required />
      <TextArea label="Hero subtitle" name="heroSubtitle" rows={3} defaultValue={settings.heroSubtitle} error={errors.heroSubtitle} required />
      <ImageField label="Hero image" name="heroImage" current={settings.heroImage} error={errors.heroImage} />
      <TextField label="About title" name="aboutTitle" defaultValue={settings.aboutTitle} error={errors.aboutTitle} required />
      <TextArea label="About text" name="aboutBody" rows={8} defaultValue={settings.aboutBody} error={errors.aboutBody} required />
      <ImageField label="About image" name="aboutImage" current={settings.aboutImage} error={errors.aboutImage} />
      <TextField label="Contact email" name="contactEmail" type="email" defaultValue={settings.contactEmail} error={errors.contactEmail} required />
      <TextField label="Contact phone" name="contactPhone" defaultValue={settings.contactPhone} error={errors.contactPhone} required />
      <TextField label="Address" name="contactAddress" defaultValue={settings.contactAddress} error={errors.contactAddress} required />
      <TextField label="Facebook" name="facebook" defaultValue={settings.facebook} error={errors.facebook} />
      <TextField label="Instagram" name="instagram" defaultValue={settings.instagram} error={errors.instagram} />
      <TextField label="YouTube" name="youtube" defaultValue={settings.youtube} error={errors.youtube} />
      <TextField label="X" name="twitter" defaultValue={settings.twitter} error={errors.twitter} />
      <TextField label="Discord" name="discord" defaultValue={settings.discord} error={errors.discord} />
      <SubmitButton>Save website settings</SubmitButton>
    </form>
  );
}

export function SeoForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateSeo, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="max-w-3xl space-y-5">
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          SEO settings saved.
        </p>
      ) : null}
      <FormStatus state={state} />
      <TextField label="Default title" name="seoTitle" defaultValue={settings.seoTitle} error={errors.seoTitle} maxLength={70} required />
      <TextArea label="Default description" name="seoDescription" rows={4} defaultValue={settings.seoDescription} error={errors.seoDescription} required />
      <TextField label="Keywords" name="seoKeywords" defaultValue={settings.seoKeywords} error={errors.seoKeywords} placeholder="esports, guides, galleries" />
      <SubmitButton>Save SEO settings</SubmitButton>
    </form>
  );
}
