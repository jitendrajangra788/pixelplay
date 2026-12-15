import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 3840; // keep up to 4K long edge for HD product photos
const WEBP_QUALITY = 90;

const HEIC_TYPES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

// Major brands used by iPhone HEIC/HEIF. AVIF shares the HEIF container but
// uses avif/avis, which sharp already decodes.
const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "mif1", "msf1"]);

function isHeic(file: File, bytes: Buffer) {
  if (bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp") {
    const brand = bytes.toString("ascii", 8, 12).replaceAll("\0", "").trim();
    if (brand === "avif" || brand === "avis") return false;
    if (HEIC_BRANDS.has(brand)) return true;
  }

  const type = file.type.toLowerCase();
  if (HEIC_TYPES.has(type)) return true;
  const name = file.name.toLowerCase();
  return name.endsWith(".heic") || name.endsWith(".heif");
}

async function heicToPng(bytes: Buffer) {
  const { default: convert } = await import("heic-convert");
  const png = await convert({
    buffer: Uint8Array.from(bytes),
    format: "PNG",
  });
  return Buffer.from(png);
}

function canUseBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function isVercelRuntime() {
  return Boolean(process.env.VERCEL);
}

async function persistUpload(filename: string, data: Buffer, contentType: string) {
  if (canUseBlob()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`uploads/${filename}`, data, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  // Vercel serverless filesystem is read-only — public/uploads cannot be created there.
  if (isVercelRuntime()) {
    throw new Error(
      "Live uploads need Vercel Blob storage. In the Vercel project open Storage → Blob → Connect, then redeploy.",
    );
  }

  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), data);
  return `/uploads/${filename}`;
}

export async function saveImage(file: FormDataEntryValue | File | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_BYTES) {
    throw new Error("Each image must be 20MB or smaller.");
  }

  const original = Buffer.from(await file.arrayBuffer());
  const heic = isHeic(file, original);
  if (!heic && !file.type.startsWith("image/")) {
    throw new Error("Upload a PNG, JPG, WEBP, GIF, or HEIC image.");
  }

  let source = original;
  if (heic) {
    try {
      source = await heicToPng(original);
    } catch {
      throw new Error("That HEIC photo could not be converted. Export it as JPG and try again.");
    }
  }

  let optimized: Buffer;
  try {
    optimized = await sharp(source)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY, effort: 4 })
      .toBuffer();
  } catch {
    throw new Error("That file could not be read as an image.");
  }

  const filename = `${Date.now()}-${randomBytes(4).toString("hex")}.webp`;
  return persistUpload(filename, optimized, "image/webp");
}

export async function savePdf(file: FormDataEntryValue | File | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > 15 * 1024 * 1024) throw new Error("The PDF must be 15MB or smaller.");
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (type !== "application/pdf" && !name.endsWith(".pdf")) throw new Error("Upload a PDF file.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 4).toString("ascii") !== "%PDF") throw new Error("That file is not a PDF.");
  const filename = `${Date.now()}-${randomBytes(4).toString("hex")}.pdf`;
  return persistUpload(filename, bytes, "application/pdf");
}

export async function removeUpload(url: string | null | undefined) {
  if (!url) return;

  if (/^https?:\/\//i.test(url) && /blob\.vercel-storage\.com/i.test(url)) {
    if (!canUseBlob()) return;
    const { del } = await import("@vercel/blob");
    await del(url).catch(() => undefined);
    return;
  }

  if (!/^\/uploads\/[a-zA-Z0-9._-]+$/.test(url)) return;
  const full = path.join(process.cwd(), "public", url);
  await unlink(full).catch(() => undefined);
}
