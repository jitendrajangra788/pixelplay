"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeContent } from "@/lib/sanitize";
import { uniqueSlug } from "@/lib/slug";
import { removeUpload, saveImage } from "@/lib/uploads";
import { parsePublishAt } from "@/lib/content-visibility";
import { checked } from "@/lib/utils";
import { blogSchema } from "@/lib/validators";

function revalidateBlogs() {
  updateTag("home");
  updateTag("blog-list");
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/admin/blogs");
}

async function readBlog(formData: FormData) {
  const content = sanitizeContent(String(formData.get("content") ?? ""));
  const parsed = blogSchema.safeParse({
    title: formData.get("title"),
    excerpt: formData.get("excerpt"),
    content,
    categoryId: formData.get("categoryId"),
    seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
    focusKeyword: formData.get("focusKeyword") ?? "",
    featured: checked(formData, "featured"),
    published: checked(formData, "published"),
    publishAt: String(formData.get("publishAt") ?? ""),
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) return { ok: false as const, state: fail("Choose a valid category.", { categoryId: "Choose a valid category." }) };
  const rawSchedule = (parsed.data.publishAt ?? "").trim();
  const publishAt = rawSchedule ? parsePublishAt(rawSchedule) : null;
  if (rawSchedule && !publishAt) {
    return { ok: false as const, state: fail("Enter a valid publish date and time.", { publishAt: "Use a valid date and time." }) };
  }
  const title = parsed.data.title;
  const excerpt = parsed.data.excerpt;
  const seoTitle = (parsed.data.seoTitle ?? "").trim() || title.slice(0, 60);
  const seoDescription = (parsed.data.seoDescription ?? "").trim() || excerpt.slice(0, 155);

  return {
    ok: true as const,
    data: {
      title,
      excerpt,
      content: parsed.data.content,
      categoryId: parsed.data.categoryId,
      seoTitle,
      seoDescription,
      focusKeyword: parsed.data.focusKeyword ?? "",
      featured: parsed.data.featured,
      published: parsed.data.published,
      publishAt,
    },
  };
}

export async function createBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const result = await readBlog(formData);
  if (!result.ok) return result.state;

  let featuredImage = "";
  try {
    featuredImage = (await saveImage(formData.get("image") as File)) ?? "";
  } catch (error) {
    const message = error instanceof Error ? error.message : "The featured image could not be saved.";
    return fail(message, { image: message });
  }
  if (!featuredImage) return fail("Add a featured image.", { image: "A featured image is required." });

  const slug = await uniqueSlug(result.data.title, async (candidate) => {
    const found = await prisma.blog.findUnique({ where: { slug: candidate }, select: { id: true } });
    return Boolean(found);
  });

  await prisma.blog.create({
    data: {
      ...result.data,
      slug,
      featuredImage,
    },
  });
  revalidateBlogs();
  redirect("/admin/blogs");
}

export async function updateBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.blog.findUnique({ where: { id } });
  if (!existing) return fail("That post no longer exists.");

  const result = await readBlog(formData);
  if (!result.ok) return result.state;

  let featuredImage = existing.featuredImage;
  try {
    const uploaded = await saveImage(formData.get("image") as File);
    if (uploaded) {
      await removeUpload(existing.featuredImage);
      featuredImage = uploaded;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The featured image could not be saved.";
    return fail(message, { image: message });
  }

  await prisma.blog.update({
    where: { id },
    data: {
      ...result.data,
      featuredImage,
    },
  });
  revalidateBlogs();
  revalidatePath(`/blog/${existing.slug}`);
  redirect("/admin/blogs");
}

export async function deleteBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.blog.findUnique({ where: { id } });
  if (!existing) return fail("That post no longer exists.");
  await prisma.blog.delete({ where: { id } });
  await removeUpload(existing.featuredImage);
  revalidateBlogs();
  revalidatePath(`/blog/${existing.slug}`);
  redirect("/admin/blogs");
}
