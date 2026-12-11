import { mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const MAX_EDGE = 2400;
const WEBP_QUALITY = 90;

const jobs = [
  {
    slug: "digit-flow",
    sources: [
      "public/media/puzzle/digit-flow.jpg",
      "C:/Users/jiten/.cursor/projects/e-project-gaming/assets/WhatsApp_Image_2026-12-11_at_08.42.08-b9b25942-2804-4c97-97c4-400edfc557ed.jpg",
    ],
    alt: "Digit Flow wooden sliding puzzle",
  },
  {
    slug: "safe-cracker-40",
    sources: [
      "public/media/puzzle/safe-cracker-40.jpg",
      "C:/Users/jiten/.cursor/projects/e-project-gaming/assets/WhatsApp_Image_2026-12-11_at_08.47.35-b59d338d-fdb8-4f92-95de-9c356d3d982d.jpg",
    ],
    alt: "Safe Cracker 40 wooden rotating ring puzzle",
  },
];

async function optimizeToUpload(sourcePath) {
  const optimized = await sharp(sourcePath)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, effort: 4 })
    .toBuffer();

  const filename = `${Date.now()}-${randomBytes(4).toString("hex")}.webp`;
  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  await sharp(optimized).toFile(path.join(directory, filename));
  return `/uploads/${filename}`;
}

async function main() {
  for (const job of jobs) {
    const puzzle = await prisma.puzzle.findUnique({
      where: { slug: job.slug },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    if (!puzzle) {
      console.log("Skip missing puzzle:", job.slug);
      continue;
    }

    let source = null;
    for (const candidate of job.sources) {
      try {
        await sharp(candidate).metadata();
        source = candidate;
        break;
      } catch {
        // try next
      }
    }
    if (!source) {
      console.log("No source for", job.slug);
      continue;
    }

    const imageUrl = await optimizeToUpload(source);
    if (puzzle.images[0]) {
      await prisma.puzzleImage.update({
        where: { id: puzzle.images[0].id },
        data: { imageUrl, alt: job.alt },
      });
    } else {
      await prisma.puzzleImage.create({
        data: { puzzleId: puzzle.id, imageUrl, alt: job.alt, sortOrder: 0 },
      });
    }
    console.log(job.slug, "->", imageUrl, "from", source);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
