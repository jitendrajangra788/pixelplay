"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { removeUpload, saveImage, savePdf } from "@/lib/uploads";
import { puzzleSchema } from "@/lib/validators";
import { checked, dollarsToCents } from "@/lib/utils";

function filesFrom(formData: FormData, name: string) {
  return formData.getAll(name).filter((file): file is File => file instanceof File && file.size > 0);
}

function optionalNumber(value: string) {
  return value ? Number(value) : null;
}

async function readPuzzle(formData: FormData) {
  const parsed = puzzleSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    difficulty: String(formData.get("difficulty") ?? ""),
    solveMinutes: String(formData.get("solveMinutes") ?? ""),
    price: String(formData.get("price") ?? ""),
    featured: checked(formData, "featured"),
    published: checked(formData, "published"),
    seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
    summary: formData.get("summary") ?? "",
    steps: formData.get("steps") ?? "",
    requireEmail: checked(formData, "requireEmail"),
    solutionPublished: checked(formData, "solutionPublished"),
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };
  const videoUrl = parsed.data.videoUrl?.trim() ?? "";
  if (videoUrl) {
    try {
      const url = new URL(videoUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad");
    } catch {
      return { ok: false as const, state: fail("Enter a valid solution video URL.", { videoUrl: "Enter a valid http or https URL." }) };
    }
  }
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) return { ok: false as const, state: fail("Choose a valid category.", { categoryId: "Choose a valid category." }) };
  return { ok: true as const, data: parsed.data, videoUrl };
}

function stepRows(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((body, index) => ({ sortOrder: index, title: `Step ${index + 1}`, body }));
}

export async function createPuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const result = await readPuzzle(formData);
  if (!result.ok) return result.state;
  const files = filesFrom(formData, "images");
  if (!files.length) return fail("Add at least one puzzle image.", { images: "Add at least one puzzle image." });

  const images: string[] = [];
  try {
    for (const file of files.slice(0, 8)) {
      const saved = await saveImage(file);
      if (saved) images.push(saved);
    }
  } catch (error) {
    await Promise.all(images.map((url) => removeUpload(url)));
    return fail(error instanceof Error ? error.message : "The images could not be saved.");
  }

  let pdfUrl = "";
  try {
    pdfUrl = (await savePdf(formData.get("pdf"))) ?? "";
  } catch (error) {
    await Promise.all(images.map((url) => removeUpload(url)));
    return fail(error instanceof Error ? error.message : "The PDF could not be saved.");
  }

  const slug = await uniqueSlug(result.data.name, async (value) => Boolean(await prisma.puzzle.findUnique({ where: { slug: value }, select: { id: true } })));
  const steps = stepRows(result.data.steps ?? "");
  await prisma.puzzle.create({
    data: {
      name: result.data.name,
      slug,
      description: result.data.description,
      difficulty: optionalNumber(result.data.difficulty),
      solveMinutes: optionalNumber(result.data.solveMinutes),
      priceCents: dollarsToCents(result.data.price),
      featured: result.data.featured,
      published: result.data.published,
      seoTitle: result.data.seoTitle ?? "",
      seoDescription: result.data.seoDescription ?? "",
      categoryId: result.data.categoryId,
      images: { create: images.map((imageUrl, sortOrder) => ({ imageUrl, alt: result.data.name, sortOrder })) },
      solution:
        result.data.solutionPublished || result.videoUrl || pdfUrl || steps.length
          ? {
              create: {
                summary: result.data.summary ?? "",
                videoUrl: result.videoUrl,
                pdfUrl,
                requireEmail: result.data.requireEmail,
                published: result.data.solutionPublished,
                steps: { create: steps },
              },
            }
          : undefined,
    },
  });
  revalidateTag("home", "max");
  revalidatePath("/", "layout");
  redirect("/admin/puzzles");
}

export async function updatePuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.puzzle.findUnique({ where: { id }, include: { images: true, solution: true } });
  if (!existing) return fail("That puzzle no longer exists.");
  const result = await readPuzzle(formData);
  if (!result.ok) return result.state;

  const removeIds = new Set(formData.getAll("removeImage").map(String));
  const kept = existing.images.filter((image) => !removeIds.has(image.id));
  const uploaded: string[] = [];
  try {
    for (const file of filesFrom(formData, "images").slice(0, 8)) {
      const saved = await saveImage(file);
      if (saved) uploaded.push(saved);
    }
  } catch (error) {
    await Promise.all(uploaded.map((url) => removeUpload(url)));
    return fail(error instanceof Error ? error.message : "The images could not be saved.");
  }
  if (!kept.length && !uploaded.length) return fail("Keep at least one image.", { images: "Keep at least one image." });

  let pdfUrl = existing.solution?.pdfUrl ?? "";
  try {
    const nextPdf = await savePdf(formData.get("pdf"));
    if (nextPdf) {
      await removeUpload(pdfUrl);
      pdfUrl = nextPdf;
    }
  } catch (error) {
    await Promise.all(uploaded.map((url) => removeUpload(url)));
    return fail(error instanceof Error ? error.message : "The PDF could not be saved.");
  }
  if (formData.get("removePdf") === "true") {
    await removeUpload(pdfUrl);
    pdfUrl = "";
  }

  const steps = stepRows(result.data.steps ?? "");
  await prisma.$transaction(async (tx) => {
    await tx.puzzleImage.deleteMany({ where: { id: { in: [...removeIds] } } });
    await tx.puzzle.update({
      where: { id },
      data: {
        name: result.data.name,
        description: result.data.description,
        difficulty: optionalNumber(result.data.difficulty),
        solveMinutes: optionalNumber(result.data.solveMinutes),
        priceCents: dollarsToCents(result.data.price),
        featured: result.data.featured,
        published: result.data.published,
        seoTitle: result.data.seoTitle ?? "",
        seoDescription: result.data.seoDescription ?? "",
        categoryId: result.data.categoryId,
        images: { create: uploaded.map((imageUrl, index) => ({ imageUrl, alt: result.data.name, sortOrder: kept.length + index })) },
      },
    });
    if (existing.solution) {
      await tx.solutionStep.deleteMany({ where: { solutionId: existing.solution.id } });
      await tx.solution.update({
        where: { id: existing.solution.id },
        data: {
          summary: result.data.summary ?? "",
          videoUrl: result.videoUrl,
          pdfUrl,
          requireEmail: result.data.requireEmail,
          published: result.data.solutionPublished,
          steps: { create: steps },
        },
      });
    } else if (result.data.solutionPublished || result.videoUrl || pdfUrl || steps.length) {
      await tx.solution.create({
        data: {
          puzzleId: id,
          summary: result.data.summary ?? "",
          videoUrl: result.videoUrl,
          pdfUrl,
          requireEmail: result.data.requireEmail,
          published: result.data.solutionPublished,
          steps: { create: steps },
        },
      });
    }
  });
  await Promise.all(existing.images.filter((image) => removeIds.has(image.id)).map((image) => removeUpload(image.imageUrl)));
  revalidateTag("home", "max");
  revalidatePath("/", "layout");
  redirect("/admin/puzzles");
}

export async function deletePuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.puzzle.findUnique({ where: { id }, include: { images: true, solution: true } });
  if (!existing) redirect("/admin/puzzles");
  await prisma.puzzle.delete({ where: { id } });
  await Promise.all([
    ...existing.images.map((image) => removeUpload(image.imageUrl)),
    removeUpload(existing.solution?.pdfUrl),
  ]);
  revalidateTag("home", "max");
  revalidatePath("/", "layout");
  redirect("/admin/puzzles");
}
