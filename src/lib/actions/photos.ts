"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { removeUpload, saveImage } from "@/lib/uploads";
import { checked } from "@/lib/utils";
import { photoSchema } from "@/lib/validators";

function filesFrom(formData: FormData, name: string) {
  return formData.getAll(name).filter((file): file is File => file instanceof File && file.size > 0);
}

async function readPhoto(formData: FormData) {
  const parsed = photoSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    categoryId: formData.get("categoryId"),
    featured: checked(formData, "featured"),
    published: checked(formData, "published"),
    sortOrder: formData.get("sortOrder") ?? "0",
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) return { ok: false as const, state: fail("Choose a valid category.", { categoryId: "Choose a valid category." }) };
  return { ok: true as const, data: { ...parsed.data, description: parsed.data.description ?? "" } };
}

export async function createPhotos(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const result = await readPhoto(formData);
  if (!result.ok) return result.state;

  const files = filesFrom(formData, "images");
  if (!files.length) return fail("Choose at least one image.", { images: "Choose at least one image." });
  if (files.length > 12) return fail("Upload up to 12 images at a time.", { images: "Upload up to 12 images at a time." });

  const created: {
    title: string;
    description: string;
    imageUrl: string;
    categoryId: string;
    featured: boolean;
    published: boolean;
    sortOrder: number;
  }[] = [];
  try {
    for (let index = 0; index < files.length; index += 1) {
      const imageUrl = await saveImage(files[index]);
      if (!imageUrl) continue;
      created.push({
        title: files.length === 1 ? result.data.title : `${result.data.title} ${index + 1}`,
        description: result.data.description,
        imageUrl,
        categoryId: result.data.categoryId,
        featured: result.data.featured,
        published: result.data.published,
        sortOrder: result.data.sortOrder + index,
      });
    }
  } catch (error) {
    await Promise.all(created.map((photo) => removeUpload(photo.imageUrl)));
    const message = error instanceof Error ? error.message : "The images could not be saved.";
    return fail(message, { images: message });
  }

  if (!created.length) return fail("Choose at least one image.", { images: "Choose at least one image." });
  await prisma.photo.createMany({ data: created });
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/gallery");
  revalidatePath("/admin/photos");
  redirect("/admin/photos");
}

export async function updatePhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.photo.findUnique({ where: { id } });
  if (!existing) return fail("That photo no longer exists.");

  const result = await readPhoto(formData);
  if (!result.ok) return result.state;

  let imageUrl = existing.imageUrl;
  try {
    const uploaded = await saveImage(formData.get("image") as File);
    if (uploaded) {
      await removeUpload(existing.imageUrl);
      imageUrl = uploaded;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The image could not be saved.";
    return fail(message, { image: message });
  }

  await prisma.photo.update({ where: { id }, data: { ...result.data, imageUrl } });
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/gallery");
  revalidatePath("/admin/photos");
  redirect("/admin/photos");
}

export async function deletePhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.photo.findUnique({ where: { id } });
  if (!existing) return fail("That photo no longer exists.");
  await prisma.photo.delete({ where: { id } });
  await removeUpload(existing.imageUrl);
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/gallery");
  revalidatePath("/admin/photos");
  redirect("/admin/photos");
}

export async function setPhotoPublished(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const published = checked(formData, "published");
  const existing = await prisma.photo.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return fail("That photo no longer exists.");
  await prisma.photo.update({ where: { id }, data: { published } });
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/gallery");
  revalidatePath("/admin/photos");
  return { ok: true, message: published ? "Photo published." : "Photo unpublished." };
}
