"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify, uniqueSlug } from "@/lib/slug";
import { notifyRestock } from "@/lib/restock-notify";
import { removeUpload, saveImage, savePdf, saveVideo } from "@/lib/uploads";
import { puzzleSchema } from "@/lib/validators";
import { checked, dollarsToCents } from "@/lib/utils";

function filesFrom(formData: FormData, name: string) {
  return formData.getAll(name).filter((file): file is File => file instanceof File && file.size > 0);
}

function revalidatePuzzleCaches(slug: string, previousSlug?: string) {
  updateTag("home");
  revalidatePath("/puzzles");
  revalidatePath(`/puzzles/${slug}`);
  if (previousSlug) revalidatePath(`/puzzles/${previousSlug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/puzzles");
}

async function saveImagesParallel(files: File[]) {
  // Batch of 2 — full parallel sharp on many large photos can stall the Node process.
  const urls: string[] = [];
  const batchSize = 2;
  try {
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const saved = await Promise.all(batch.map((file) => saveImage(file)));
      for (const url of saved) if (url) urls.push(url);
    }
  } catch (error) {
    await Promise.all(urls.map((url) => removeUpload(url)));
    throw error instanceof Error ? error : new Error("The images could not be saved.");
  }
  return urls;
}

function optionalNumber(value: string) {
  return value ? Number(value) : null;
}

function optionalInt(value: string | undefined, fallback: number) {
  if (!value) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function httpUrlOrEmpty(value: string, field: string) {
  const videoUrl = value.trim();
  if (!videoUrl) return { ok: true as const, value: "" };
  if (/^\/uploads\/.+/i.test(videoUrl)) return { ok: true as const, value: videoUrl };
  try {
    const url = new URL(videoUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad");
    return { ok: true as const, value: videoUrl };
  } catch {
    return { ok: false as const, state: fail(`Enter a valid ${field} URL.`, { [field]: "Enter a valid http or https URL." }) };
  }
}

type VariantInput = {
  name: string;
  sku: string;
  optionLabel: string;
  priceCents: number;
  stockQty: number;
};

function parseVariants(raw: string | undefined): { ok: true; rows: VariantInput[] } | { ok: false; state: ActionState } {
  const text = (raw ?? "").trim();
  if (!text) return { ok: true, rows: [] };
  const rows: VariantInput[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [name = "", sku = "", optionLabel = "", price = "0", stock = "0"] = trimmed.split("|").map((part) => part.trim());
    if (!name) return { ok: false, state: fail("Each variant needs a name.", { variants: "Use: Name | SKU | Option | Price | Stock" }) };
    if (price && !/^\d{1,5}(\.\d{1,2})?$/.test(price)) {
      return { ok: false, state: fail("Variant prices must look like 499 or 499.00.", { variants: "Fix the price column." }) };
    }
    if (stock && (!Number.isInteger(Number(stock)) || Number(stock) < 0 || Number(stock) > 1_000_000)) {
      return { ok: false, state: fail("Variant stock must be a whole number.", { variants: "Fix the stock column." }) };
    }
    rows.push({
      name: name.slice(0, 120),
      sku: sku.slice(0, 64),
      optionLabel: optionLabel.slice(0, 120),
      priceCents: dollarsToCents(price || "0"),
      stockQty: Number(stock || "0"),
    });
    if (rows.length > 40) return { ok: false, state: fail("Keep variants to 40 or fewer.", { variants: "Too many variants." }) };
  }
  return { ok: true, rows };
}

function normalizeDescriptionHtml(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "<p></p>" || raw === "<p><br></p>") return "";
  return raw;
}

async function readPuzzle(formData: FormData) {
  const parsed = puzzleSchema.safeParse({
    name: formData.get("name"),
    nameHi: formData.get("nameHi") ?? "",
    slug: formData.get("slug") ?? "",
    description: normalizeDescriptionHtml(formData.get("description")),
    descriptionHi: formData.get("descriptionHi") ?? "",
    shortDescription: formData.get("shortDescription") ?? "",
    shortDescriptionHi: formData.get("shortDescriptionHi") ?? "",
    brand: formData.get("brand") ?? "",
    sku: formData.get("sku") ?? "",
    barcode: formData.get("barcode") ?? "",
    categoryId: formData.get("categoryId"),
    difficulty: String(formData.get("difficulty") ?? ""),
    solveMinutes: String(formData.get("solveMinutes") ?? ""),
    price: String(formData.get("price") ?? ""),
    compareAt: String(formData.get("compareAt") ?? "0"),
    cost: String(formData.get("cost") ?? "0"),
    taxPercent: String(formData.get("taxPercent") ?? ""),
    trackInventory: checked(formData, "trackInventory"),
    stockQty: String(formData.get("stockQty") ?? ""),
    lowStockAt: String(formData.get("lowStockAt") ?? ""),
    allowBackorder: checked(formData, "allowBackorder"),
    weightGrams: String(formData.get("weightGrams") ?? ""),
    lengthMm: String(formData.get("lengthMm") ?? ""),
    widthMm: String(formData.get("widthMm") ?? ""),
    heightMm: String(formData.get("heightMm") ?? ""),
    productVideoUrl: formData.get("productVideoUrl") ?? "",
    specsText: formData.get("specsText") ?? "",
    featuresText: formData.get("featuresText") ?? "",
    benefitsText: formData.get("benefitsText") ?? "",
    instructionsText: formData.get("instructionsText") ?? "",
    instructionsTextHi: formData.get("instructionsTextHi") ?? "",
    warrantyText: formData.get("warrantyText") ?? "",
    featured: checked(formData, "featured"),
    published: checked(formData, "published"),
    seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
    focusKeyword: formData.get("focusKeyword") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
    summary: formData.get("summary") ?? "",
    steps: formData.get("steps") ?? "",
    requireEmail: checked(formData, "requireEmail"),
    solutionPublished: checked(formData, "solutionPublished"),
    variants: formData.get("variants") ?? "",
  });
  if (!parsed.success) return { ok: false as const, state: fail("Check the highlighted fields.", fieldErrors(parsed.error.issues)) };

  const solutionVideo = httpUrlOrEmpty(parsed.data.videoUrl ?? "", "videoUrl");
  if (!solutionVideo.ok) return solutionVideo;
  const productVideo = httpUrlOrEmpty(parsed.data.productVideoUrl ?? "", "productVideoUrl");
  if (!productVideo.ok) return productVideo;

  const variants = parseVariants(parsed.data.variants);
  if (!variants.ok) return variants;

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) return { ok: false as const, state: fail("Choose a valid category.", { categoryId: "Choose a valid category." }) };

  const compareAtCents = dollarsToCents(parsed.data.compareAt);
  const priceCents = dollarsToCents(parsed.data.price);
  if (compareAtCents > 0 && compareAtCents < priceCents) {
    return { ok: false as const, state: fail("Compare-at price should be higher than the selling price.", { compareAt: "Must be ≥ selling price." }) };
  }

  return {
    ok: true as const,
    data: parsed.data,
    videoUrl: solutionVideo.value,
    productVideoUrl: productVideo.value,
    variants: variants.rows,
    priceCents,
    compareAtCents,
    costCents: dollarsToCents(parsed.data.cost),
  };
}

function stepRows(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((body, index) => ({ sortOrder: index, title: `Step ${index + 1}`, body }));
}

function commerceFields(result: Awaited<ReturnType<typeof readPuzzle>> & { ok: true }) {
  return {
    nameHi: result.data.nameHi ?? "",
    shortDescription: result.data.shortDescription ?? "",
    shortDescriptionHi: result.data.shortDescriptionHi ?? "",
    descriptionHi: result.data.descriptionHi ?? "",
    brand: result.data.brand ?? "",
    sku: result.data.sku ?? "",
    barcode: result.data.barcode ?? "",
    difficulty: null,
    solveMinutes: null,
    priceCents: result.priceCents,
    compareAtCents: result.compareAtCents,
    costCents: result.costCents,
    taxPercent: result.data.taxPercent ? Number(result.data.taxPercent) : 0,
    trackInventory: result.data.trackInventory,
    stockQty: optionalInt(result.data.stockQty, 0),
    lowStockAt: optionalInt(result.data.lowStockAt, 5),
    allowBackorder: result.data.allowBackorder,
    weightGrams: optionalNumber(result.data.weightGrams ?? ""),
    lengthMm: optionalNumber(result.data.lengthMm ?? ""),
    widthMm: optionalNumber(result.data.widthMm ?? ""),
    heightMm: optionalNumber(result.data.heightMm ?? ""),
    productVideoUrl: result.productVideoUrl,
    specsText: result.data.specsText ?? "",
    featuresText: result.data.featuresText ?? "",
    benefitsText: result.data.benefitsText ?? "",
    instructionsText: result.data.instructionsText ?? "",
    instructionsTextHi: result.data.instructionsTextHi ?? "",
    warrantyText: result.data.warrantyText ?? "",
    featured: result.data.featured,
    published: result.data.published,
    seoTitle: result.data.seoTitle ?? "",
    seoDescription: result.data.seoDescription ?? "",
    focusKeyword: result.data.focusKeyword ?? "",
    categoryId: result.data.categoryId,
  };
}

export async function createPuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const result = await readPuzzle(formData);
  if (!result.ok) return result.state;
  const files = filesFrom(formData, "images");
  if (!files.length) return fail("Add at least one puzzle image.", { images: "Add at least one puzzle image." });

  let images: string[] = [];
  try {
    images = await saveImagesParallel(files.slice(0, 8));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The images could not be saved.";
    return fail(message, { images: message });
  }
  if (!images.length) return fail("Add at least one puzzle image.", { images: "Add at least one puzzle image." });

  let pdfUrl = "";
  let productVideoUrl = result.productVideoUrl;
  const [pdfResult, videoResult] = await Promise.allSettled([
    savePdf(formData.get("pdf")),
    saveVideo(formData.get("productVideo")),
  ]);
  if (pdfResult.status === "fulfilled") pdfUrl = pdfResult.value ?? "";
  if (videoResult.status === "fulfilled" && videoResult.value) productVideoUrl = videoResult.value;
  if (pdfResult.status === "rejected" || videoResult.status === "rejected") {
    await Promise.all([
      ...images.map((url) => removeUpload(url)),
      removeUpload(pdfUrl),
      videoResult.status === "fulfilled" ? removeUpload(videoResult.value) : Promise.resolve(),
    ]);
    const reason =
      (pdfResult.status === "rejected" ? pdfResult.reason : null) ??
      (videoResult.status === "rejected" ? videoResult.reason : null);
    const message = reason instanceof Error ? reason.message : "A media file could not be saved.";
    const field = pdfResult.status === "rejected" ? "pdf" : "productVideoUrl";
    return fail(message, { [field]: message });
  }

  const slugBase = (result.data.slug || result.data.name).trim();
  const slug = await uniqueSlug(slugBase, async (value) => Boolean(await prisma.puzzle.findUnique({ where: { slug: value }, select: { id: true } })));
  const steps = stepRows(result.data.steps ?? "");
  const created = await prisma.puzzle.create({
    data: {
      name: result.data.name,
      slug,
      description: result.data.description,
      ...commerceFields(result),
      productVideoUrl,
      images: { create: images.map((imageUrl, sortOrder) => ({ imageUrl, alt: result.data.name, sortOrder })) },
      variants: result.variants.length
        ? { create: result.variants.map((variant, sortOrder) => ({ ...variant, sortOrder })) }
        : undefined,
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
    select: { id: true, slug: true, published: true },
  });
  revalidatePuzzleCaches(created.slug);
  redirect(`/admin/puzzles/${created.id}/edit`);
}

export async function updatePuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.puzzle.findUnique({ where: { id }, include: { images: true, solution: true } });
  if (!existing) return fail("That puzzle no longer exists.");
  const result = await readPuzzle(formData);
  if (!result.ok) return result.state;

  const removeIds = new Set(formData.getAll("removeImage").map(String));
  const kept = existing.images.filter((image) => !removeIds.has(image.id));
  const room = Math.max(0, 8 - kept.length);
  let uploaded: string[] = [];
  try {
    uploaded = await saveImagesParallel(filesFrom(formData, "images").slice(0, room));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The images could not be saved.";
    return fail(message, { images: message });
  }
  if (!kept.length && !uploaded.length) return fail("Keep at least one image.", { images: "Keep at least one image." });

  let pdfUrl = existing.solution?.pdfUrl ?? "";
  let productVideoUrl = result.productVideoUrl;
  const [pdfResult, videoResult] = await Promise.allSettled([
    savePdf(formData.get("pdf")),
    saveVideo(formData.get("productVideo")),
  ]);
  if (pdfResult.status === "rejected" || videoResult.status === "rejected") {
    await Promise.all([
      ...uploaded.map((url) => removeUpload(url)),
      videoResult.status === "fulfilled" ? removeUpload(videoResult.value) : Promise.resolve(),
      pdfResult.status === "fulfilled" ? removeUpload(pdfResult.value) : Promise.resolve(),
    ]);
    const reason =
      (pdfResult.status === "rejected" ? pdfResult.reason : null) ??
      (videoResult.status === "rejected" ? videoResult.reason : null);
    const message = reason instanceof Error ? reason.message : "A media file could not be saved.";
    const field = pdfResult.status === "rejected" ? "pdf" : "productVideoUrl";
    return fail(message, { [field]: message });
  }
  const nextPdf = pdfResult.value;
  const uploadedVideo = videoResult.value;
  if (nextPdf) {
    await removeUpload(pdfUrl);
    pdfUrl = nextPdf;
  }
  if (uploadedVideo) {
    if (existing.productVideoUrl && existing.productVideoUrl !== uploadedVideo) {
      await removeUpload(existing.productVideoUrl);
    }
    productVideoUrl = uploadedVideo;
  }
  if (checked(formData, "removePdf")) {
    await removeUpload(pdfUrl);
    pdfUrl = "";
  }
  if (checked(formData, "removeProductVideo")) {
    await removeUpload(productVideoUrl || existing.productVideoUrl);
    productVideoUrl = "";
  }

  const steps = stepRows(result.data.steps ?? "");
  const slugBase = (result.data.slug || result.data.name).trim();
  const desiredSlug = slugify(slugBase);
  const nextSlug =
    desiredSlug === existing.slug
      ? existing.slug
      : await uniqueSlug(slugBase, async (value) => {
          const hit = await prisma.puzzle.findUnique({ where: { slug: value }, select: { id: true } });
          return Boolean(hit && hit.id !== id);
        });

  await prisma.$transaction(async (tx) => {
    await Promise.all([
      removeIds.size ? tx.puzzleImage.deleteMany({ where: { id: { in: [...removeIds] } } }) : Promise.resolve(),
      tx.puzzleVariant.deleteMany({ where: { puzzleId: id } }),
    ]);
    await tx.puzzle.update({
      where: { id },
      data: {
        name: result.data.name,
        slug: nextSlug,
        description: result.data.description,
        ...commerceFields(result),
        productVideoUrl,
        images: { create: uploaded.map((imageUrl, index) => ({ imageUrl, alt: result.data.name, sortOrder: kept.length + index })) },
        variants: result.variants.length
          ? { create: result.variants.map((variant, sortOrder) => ({ ...variant, sortOrder })) }
          : undefined,
      },
    });

    if (kept.length) {
      await Promise.all(
        kept.map((image) => {
          const alt = String(formData.get(`imageAlt_${image.id}`) ?? image.alt).slice(0, 160);
          const sortRaw = String(formData.get(`imageSort_${image.id}`) ?? image.sortOrder);
          const sortOrder = Number.isFinite(Number(sortRaw)) ? Math.trunc(Number(sortRaw)) : image.sortOrder;
          if (alt === image.alt && sortOrder === image.sortOrder) return Promise.resolve();
          return tx.puzzleImage.update({ where: { id: image.id }, data: { alt, sortOrder } });
        }),
      );
    }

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
  revalidatePuzzleCaches(nextSlug, existing.slug !== nextSlug ? existing.slug : undefined);

  // If this edit brought a sold-out puzzle back in stock, email its waitlist.
  const nowInStock = !result.data.trackInventory || optionalInt(result.data.stockQty, 0) > 0;
  const wasInStock = !existing.trackInventory || existing.stockQty > 0;
  if (!wasInStock && nowInStock) {
    await notifyRestock(id).catch(() => undefined);
  }

  // Skip full page reload when media files did not change — publish/text saves feel instant.
  const mediaChanged =
    uploaded.length > 0 ||
    Boolean(nextPdf) ||
    Boolean(uploadedVideo) ||
    removeIds.size > 0 ||
    checked(formData, "removePdf") ||
    checked(formData, "removeProductVideo");
  if (mediaChanged || existing.slug !== nextSlug) {
    redirect(`/admin/puzzles/${id}/edit`);
  }
  return {
    ok: true,
    message: result.data.published ? "Published." : "Draft saved.",
  };
}

export async function deletePuzzle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("catalog:write");
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.puzzle.findUnique({ where: { id }, include: { images: true, solution: true } });
  if (!existing) redirect("/admin/puzzles");
  await prisma.puzzle.delete({ where: { id } });
  await Promise.all([
    ...existing.images.map((image) => removeUpload(image.imageUrl)),
    removeUpload(existing.solution?.pdfUrl),
  ]);
  await logAudit({
    actor,
    action: "puzzle.delete",
    entityType: "Puzzle",
    entityId: existing.id,
    meta: { slug: existing.slug, name: existing.name },
  });
  revalidatePuzzleCaches(existing.slug);
  redirect("/admin/puzzles");
}
