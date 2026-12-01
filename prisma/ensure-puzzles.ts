import { PrismaClient } from "@prisma/client";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

async function main() {
const photos = await prisma.photo.findMany({
  where: { category: { slug: "iq-puzzles", active: true } },
  include: { category: true },
  orderBy: { createdAt: "asc" },
});

const prices = [2495, 2795, 3295, 3495, 2995];
let created = 0;
for (const photo of photos) {
  const slug = slugify(photo.title);
  const existing = await prisma.puzzle.findUnique({ where: { slug }, select: { id: true } });
  if (existing) continue;
  const description = photo.description.trim().length >= 10 ? photo.description.trim() : `${photo.title}. A wooden puzzle from the ${photo.category.name} shelf.`;
  await prisma.puzzle.create({
    data: {
      name: photo.title,
      slug,
      description,
      published: true,
      priceCents: prices[created % prices.length],
      categoryId: photo.categoryId,
      images: { create: [{ imageUrl: photo.imageUrl, alt: photo.title, sortOrder: 0 }] },
    },
  });
  created += 1;
}

console.log(`Puzzles created: ${created}`);

const settings = await prisma.setting.findUnique({ where: { id: "site" } });
if (settings?.siteName === "Nexora") {
  await prisma.setting.update({
    where: { id: "site" },
    data: {
      siteName: "A3 IQ Puzzles",
      tagline: "Challenge · Solve · Evolve",
      seoTitle: "A3 IQ Puzzles",
      seoDescription: "Wooden IQ puzzles to challenge, solve, and evolve. Shop the A3 IQ Puzzles catalog.",
      seoKeywords: "IQ puzzles, wooden puzzles, brain teasers, A3 IQ Puzzles",
      aboutTitle: "A3 IQ Puzzles",
      aboutBody: settings.aboutBody.replaceAll("Nexora", "A3 IQ Puzzles"),
    },
  });
  console.log("Renamed the site to A3 IQ Puzzles.");
}
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
