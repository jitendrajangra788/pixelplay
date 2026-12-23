"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requirePermission } from "@/lib/auth";
import { wouldCreateCycle } from "@/lib/category-tree";
import { prisma } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { removeUpload, saveImage } from "@/lib/uploads";
import { checked } from "@/lib/utils";
import { categorySchema, linkSchema } from "@/lib/validators";

function readLinks(formData: FormData) {
  const titles = formData.getAll("linkTitle").map(String);
  const urls = formData.getAll("linkUrl").map(String);
  const links: { title: string; url: string }[] = [];
  const errors: Record<string, string> = {};

  titles.forEach((title, index) => {
    const url = urls[index] ?? "";
    if (!title.trim() && !url.trim()) return;
    const parsed = linkSchema.safeParse({ title, url });
    if (!parsed.success) {
      errors.links = parsed.error.issues[0]?.message ?? "Check the external links.";
      return;
    }
    links.push(parsed.data);
  });

  return { links, errors };
}

async function readCategory(formData: FormData, categoryId?: string) {
  const parentRaw = String(formData.get("parentId") ?? "").trim();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    parentId: parentRaw || undefined,
    seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
    focusKeyword: formData.get("focusKeyword") ?? "",
    featured: checked(formData, "featured"),
    showOnHome: checked(formData, "showOnHome"),
    active: checked(formData, "active"),
  });
  const { links, errors } = readLinks(formData);
  if (!parsed.success || Object.keys(errors).length) {
    return {
      ok: false as const,
      state: fail("Check the highlighted fields.", {
        ...(parsed.success ? {} : fieldErrors(parsed.error.issues)),
        ...errors,
      }),
    };
  }

  const parentId = parsed.data.parentId || null;
  if (parentId) {
    const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true } });
    if (!parent) return { ok: false as const, state: fail("Choose a valid parent category.", { parentId: "Parent not found." }) };
  }
  if (categoryId) {
    const rows = await prisma.category.findMany({ select: { id: true, parentId: true } });
    if (wouldCreateCycle(rows, categoryId, parentId)) {
      return { ok: false as const, state: fail("That parent would create a circular category tree.", { parentId: "Circular parent." }) };
    }
  }

  return { ok: true as const, data: { ...parsed.data, parentId }, links };
}

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const result = await readCategory(formData);
  if (!result.ok) return result.state;

  let cover = "/media/puzzle/img_1995.webp";
  let banner = "";
  try {
    cover = (await saveImage(formData.get("image") as File)) ?? cover;
    banner = (await saveImage(formData.get("banner") as File)) ?? "";
  } catch (error) {
    const message = error instanceof Error ? error.message : "The image could not be saved.";
    return fail(message, { image: message });
  }

  const slug = await uniqueSlug(result.data.name, async (candidate) => {
    const found = await prisma.category.findUnique({ where: { slug: candidate }, select: { id: true } });
    return Boolean(found);
  });

  const siblings = await prisma.category.count({ where: { parentId: result.data.parentId } });

  await prisma.category.create({
    data: {
      name: result.data.name,
      description: result.data.description,
      parentId: result.data.parentId,
      seoTitle: result.data.seoTitle ?? "",
      seoDescription: result.data.seoDescription ?? "",
      focusKeyword: result.data.focusKeyword ?? "",
      featured: result.data.featured,
      showOnHome: result.data.showOnHome,
      active: result.data.active,
      sortOrder: siblings,
      slug,
      coverImage: cover,
      bannerImage: banner,
      icon: String(formData.get("icon") ?? "").trim(),
      links: { create: result.links },
    },
  });

  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function updateCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return fail("That category no longer exists.");

  const result = await readCategory(formData, id);
  if (!result.ok) return result.state;

  let cover = existing.coverImage;
  let banner = existing.bannerImage;
  try {
    const uploaded = await saveImage(formData.get("image") as File);
    if (uploaded) {
      await removeUpload(existing.coverImage);
      cover = uploaded;
    }
    const uploadedBanner = await saveImage(formData.get("banner") as File);
    if (uploadedBanner) {
      await removeUpload(existing.bannerImage);
      banner = uploadedBanner;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The image could not be saved.";
    return fail(message, { image: message });
  }

  await prisma.$transaction([
    prisma.category.update({
      where: { id },
      data: {
        name: result.data.name,
        description: result.data.description,
        parentId: result.data.parentId,
        seoTitle: result.data.seoTitle ?? "",
        seoDescription: result.data.seoDescription ?? "",
        focusKeyword: result.data.focusKeyword ?? "",
        featured: result.data.featured,
        showOnHome: result.data.showOnHome,
        active: result.data.active,
        coverImage: cover,
        bannerImage: banner,
        icon: String(formData.get("icon") ?? "").trim(),
      },
    }),
    prisma.gameLink.deleteMany({ where: { categoryId: id } }),
    ...(result.links.length
      ? [prisma.gameLink.createMany({ data: result.links.map((link) => ({ ...link, categoryId: id })) })]
      : []),
  ]);

  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath(`/categories/${existing.slug}`);
  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function deleteCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { children: true, puzzles: true, videos: true, photos: true, blogs: true } } },
  });
  if (!existing) return fail("That category no longer exists.");
  if (existing._count.children > 0) {
    return fail("Move or delete child categories first.");
  }
  if (existing._count.puzzles || existing._count.videos || existing._count.photos || existing._count.blogs) {
    return fail("Move or delete the puzzles, videos, photos, and posts in this category first.");
  }

  try {
    await prisma.category.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return fail("Move or delete related content before deleting this category.");
    }
    throw error;
  }

  await removeUpload(existing.coverImage);
  await removeUpload(existing.bannerImage);
  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath(`/categories/${existing.slug}`);
  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function reorderCategories(formData: FormData): Promise<void> {
  await requirePermission("catalog:write");
  const orderedIds = formData.getAll("orderedId").map(String).filter(Boolean);
  const parentIdRaw = String(formData.get("parentId") ?? "").trim();
  const parentId = parentIdRaw || null;
  if (!orderedIds.length) return;

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.category.update({
        where: { id },
        data: { sortOrder: index, parentId },
      }),
    ),
  );

  updateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath("/admin/categories");
}
