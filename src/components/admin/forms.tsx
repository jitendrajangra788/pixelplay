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
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";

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
    <form action={action}>
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard title="1. Category basics" description="Name shop pe dikhega. Parent empty = top level.">
          <TextField label="Name" name="name" defaultValue={category?.name} error={errors.name} required />
          <TextArea label="Short description" name="description" rows={3} defaultValue={category?.description} error={errors.description} required />
          <SelectField label="Parent category" name="parentId" defaultValue={category?.parentId ?? ""} error={errors.parentId}>
            <option value="">None (top level)</option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.name}
              </option>
            ))}
          </SelectField>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="Active" name="active" defaultChecked={category?.active ?? true} />
            <CheckField label="Featured" name="featured" defaultChecked={category?.featured ?? false} />
            <CheckField label="Show on homepage" name="showOnHome" defaultChecked={category?.showOnHome ?? false} />
          </div>
        </AdminFormCard>
        <AdminFormCard title="2. Images" description="Cover optional — blank pe default use hoga.">
          <ImageField label="Cover image" current={category?.coverImage} error={errors.image} />
          <ImageField label="Banner image" name="banner" current={category?.bannerImage} error={errors.banner} />
          <TextField label="Icon (emoji / short)" name="icon" defaultValue={category?.icon} maxLength={24} />
        </AdminFormCard>
        <AdminFormCard title="3. SEO (optional)">
          <TextField label="SEO title" name="seoTitle" defaultValue={category?.seoTitle} error={errors.seoTitle} maxLength={70} />
          <TextArea label="SEO description" name="seoDescription" rows={2} defaultValue={category?.seoDescription} error={errors.seoDescription} maxLength={160} />
          <TextField label="Focus keyword" name="focusKeyword" defaultValue={category?.focusKeyword} error={errors.focusKeyword} maxLength={80} />
          <LinkFields links={category?.links ?? []} error={errors.links} />
          <SubmitButton>{category ? "Save category" : "Create category"}</SubmitButton>
        </AdminFormCard>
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
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard title="1. Video" description="YouTube / Vimeo link best hai. Thumbnail blank = auto YouTube image.">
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
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="Published" name="published" defaultChecked={video?.published ?? false} />
            <CheckField label="Featured" name="featured" defaultChecked={video?.featured ?? false} />
          </div>
        </AdminFormCard>
        <AdminFormCard title="2. SEO (optional)">
          <TextField label="SEO title" name="seoTitle" defaultValue={video?.seoTitle} error={errors.seoTitle} maxLength={70} />
          <TextArea label="SEO description" name="seoDescription" rows={2} defaultValue={video?.seoDescription} error={errors.seoDescription} maxLength={160} />
          <TextField label="Focus keyword" name="focusKeyword" defaultValue={video?.focusKeyword} error={errors.focusKeyword} />
          <SubmitButton>{video ? "Save video" : "Create video"}</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}

export function PhotoUploadForm({ categories }: { categories: Option[] }) {
  const [state, action] = useActionState(createPhotos, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard title="Upload photos" description="Ek saath multi-select OK. Title har photo pe apply hota hai.">
          <TextField label="Title" name="title" error={errors.title} required />
          <TextArea label="Description" name="description" rows={2} error={errors.description} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <SelectField label="Category" name="categoryId" defaultValue="" error={errors.categoryId} required>
              <CategoryOptions categories={categories} />
            </SelectField>
            <TextField label="Sort start" name="sortOrder" type="number" min={0} defaultValue={0} error={errors.sortOrder} />
          </div>
          <ImageField label="Images" name="images" multiple required error={errors.images} />
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="Featured" name="featured" defaultChecked={false} />
            <CheckField label="Published" name="published" defaultChecked />
          </div>
          <p className="text-[11px] text-neutral-500">Max 12 images. Multi-file titles become Name 1, Name 2…</p>
          <SubmitButton>Upload photos</SubmitButton>
        </AdminFormCard>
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
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard title="Photo details">
          <TextField label="Title" name="title" defaultValue={photo.title} error={errors.title} required />
          <TextArea label="Description" name="description" rows={2} defaultValue={photo.description} error={errors.description} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <SelectField label="Category" name="categoryId" defaultValue={photo.categoryId} error={errors.categoryId} required>
              <CategoryOptions categories={categories} />
            </SelectField>
            <TextField label="Sort order" name="sortOrder" type="number" min={0} defaultValue={photo.sortOrder} error={errors.sortOrder} />
          </div>
          <ImageField label="Replace image" current={photo.imageUrl} error={errors.image} />
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="Featured" name="featured" defaultChecked={photo.featured} />
            <CheckField label="Published" name="published" defaultChecked={photo.published} />
          </div>
          <SubmitButton>Save photo</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}

export function WebsiteForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateWebsite, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      <AdminFormStack cols={2}>
        {saved ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 xl:col-span-2" role="status">
            Website settings saved.
          </p>
        ) : null}
        <div className="xl:col-span-2">
          <FormStatus state={state} />
        </div>
        <AdminFormCard title="1. Brand" description="Site name & tagline har page pe dikhte hain.">
          <TextField label="Site name" name="siteName" defaultValue={settings.siteName} error={errors.siteName} required />
          <TextField label="Tagline" name="tagline" defaultValue={settings.tagline} error={errors.tagline} required />
        </AdminFormCard>
        <AdminFormCard title="2. Home hero">
          <TextField label="Eyebrow" name="heroEyebrow" defaultValue={settings.heroEyebrow} error={errors.heroEyebrow} required />
          <TextField label="Hero title" name="heroTitle" defaultValue={settings.heroTitle} error={errors.heroTitle} required />
          <TextArea label="Hero subtitle" name="heroSubtitle" rows={2} defaultValue={settings.heroSubtitle} error={errors.heroSubtitle} required />
          <ImageField label="Hero image" name="heroImage" current={settings.heroImage} error={errors.heroImage} />
        </AdminFormCard>
        <AdminFormCard title="3. About page">
          <TextField label="About title" name="aboutTitle" defaultValue={settings.aboutTitle} error={errors.aboutTitle} required />
          <TextArea label="About text" name="aboutBody" rows={5} defaultValue={settings.aboutBody} error={errors.aboutBody} required />
          <ImageField label="About image" name="aboutImage" current={settings.aboutImage} error={errors.aboutImage} />
        </AdminFormCard>
        <AdminFormCard title="4. Contact & social">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <TextField label="Email" name="contactEmail" type="email" defaultValue={settings.contactEmail} error={errors.contactEmail} required />
            <TextField label="Phone" name="contactPhone" defaultValue={settings.contactPhone} error={errors.contactPhone} required />
          </div>
          <TextField label="Address" name="contactAddress" defaultValue={settings.contactAddress} error={errors.contactAddress} required />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <TextField label="Instagram" name="instagram" defaultValue={settings.instagram} error={errors.instagram} />
            <TextField label="YouTube" name="youtube" defaultValue={settings.youtube} error={errors.youtube} />
            <TextField label="Facebook" name="facebook" defaultValue={settings.facebook} error={errors.facebook} />
            <TextField label="X" name="twitter" defaultValue={settings.twitter} error={errors.twitter} />
          </div>
          <TextField
            label="WhatsApp / Discord link"
            name="discord"
            defaultValue={settings.discord}
            error={errors.discord}
            placeholder="https://wa.me/91…"
            hint="WhatsApp: https://wa.me/916367964540"
          />
          <SubmitButton>Save website settings</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}

export function SeoForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateSeo, initialState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action}>
      <AdminFormStack>
        {saved ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800" role="status">
            SEO settings saved.
          </p>
        ) : null}
        <FormStatus state={state} />
        <AdminFormCard title="Default SEO" description="Pages bina apne SEO ke ye defaults use karti hain.">
          <TextField label="Default title" name="seoTitle" defaultValue={settings.seoTitle} error={errors.seoTitle} maxLength={70} required />
          <TextArea label="Default description" name="seoDescription" rows={3} defaultValue={settings.seoDescription} error={errors.seoDescription} required />
          <TextField label="Keywords" name="seoKeywords" defaultValue={settings.seoKeywords} error={errors.seoKeywords} placeholder="wooden puzzle, iq puzzle…" />
          <SubmitButton>Save SEO settings</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}
