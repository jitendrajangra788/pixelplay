"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { removeUpload, saveImage } from "@/lib/uploads";
import { checked } from "@/lib/utils";
import { collectionSchema } from "@/lib/validators";

function readCollection(formData: FormData) {
  const puzzleIds = formData
    .getAll("puzzleId")
    .map(String)
    .map((value) => value.trim())
    .filter(Boolean);
  const parsed = collectionSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
    featured: checked(formData, "featured"),
    active: checked(formData, "active"),
    puzzleIds,
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };
  return { ok: true as const, data: parsed.data };
}

export async function createCollection(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const result = readCollection(formData);
  if (!result.ok) return result.state;

  let cover = "";
  try {
    cover = (await saveImage(formData.get("image") as File)) ?? "";
  } catch (error) {
    const message = error instanceof Error ? error.message : "The cover image could not be saved.";
    return fail(message, { image: message });
  }

  const slug = await uniqueSlug(result.data.name, async (candidate) => {
    const found = await prisma.collection.findUnique({ where: { slug: candidate }, select: { id: true } });
    return Boolean(found);
  });

  const count = await prisma.collection.count();
  await prisma.collection.create({
    data: {
      name: result.data.name,
      description: result.data.description,
      seoTitle: result.data.seoTitle ?? "",
      seoDescription: result.data.seoDescription ?? "",
      featured: result.data.featured,
      active: result.data.active,
      sortOrder: count,
      slug,
      coverImage: cover,
      puzzles: {
        create: result.data.puzzleIds.map((puzzleId, index) => ({ puzzleId, sortOrder: index })),
      },
    },
  });

  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/admin/collections");
  redirect("/admin/collections");
}

export async function updateCollection(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.collection.findUnique({ where: { id } });
  if (!existing) return fail("That collection no longer exists.");

  const result = readCollection(formData);
  if (!result.ok) return result.state;

  let cover = existing.coverImage;
  try {
    const uploaded = await saveImage(formData.get("image") as File);
    if (uploaded) {
      await removeUpload(existing.coverImage);
      cover = uploaded;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The cover image could not be saved.";
    return fail(message, { image: message });
  }

  await prisma.$transaction([
    prisma.collection.update({
      where: { id },
      data: {
        name: result.data.name,
        description: result.data.description,
        seoTitle: result.data.seoTitle ?? "",
        seoDescription: result.data.seoDescription ?? "",
        featured: result.data.featured,
        active: result.data.active,
        coverImage: cover,
      },
    }),
    prisma.collectionPuzzle.deleteMany({ where: { collectionId: id } }),
    ...(result.data.puzzleIds.length
      ? [
          prisma.collectionPuzzle.createMany({
            data: result.data.puzzleIds.map((puzzleId, index) => ({ collectionId: id, puzzleId, sortOrder: index })),
          }),
        ]
      : []),
  ]);

  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/admin/collections");
  redirect("/admin/collections");
}

export async function deleteCollection(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.collection.findUnique({ where: { id } });
  if (!existing) return fail("That collection no longer exists.");
  await prisma.collection.delete({ where: { id } });
  await removeUpload(existing.coverImage);
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/admin/collections");
  redirect("/admin/collections");
}
