const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const extraCategories = [
  {
    name: "Beginner Wood",
    slug: "beginner-wood",
    description: "Gentle entry puzzles for first-time solvers and younger minds.",
    coverImage: "/media/puzzle/img_1937.webp",
  },
  {
    name: "Expert Challenges",
    slug: "expert-challenges",
    description: "High-difficulty wooden IQ pieces for long evening sessions.",
    coverImage: "/media/puzzle/img_1947.webp",
  },
  {
    name: "Desktop Mini",
    slug: "desktop-mini",
    description: "Compact puzzles that live next to the keyboard.",
    coverImage: "/media/puzzle/img_1981.webp",
  },
  {
    name: "Gift Sets",
    slug: "gift-sets",
    description: "Ready-to-gift wooden brain teasers with shelf appeal.",
    coverImage: "/media/puzzle/img_1991.webp",
  },
  {
    name: "Mechanical Wheels",
    slug: "mechanical-wheels",
    description: "Circular and geared mechanisms with spinning spokes.",
    coverImage: "/media/puzzle/img_1995.webp",
  },
  {
    name: "Sliding Boards",
    slug: "sliding-boards",
    description: "Track-and-tile boards with numbered wooden sliders.",
    coverImage: "/media/puzzle/img_2005.webp",
  },
];

const puzzleMeta = {
  "letter-wheel-on-its-edge": { difficulty: 7, solveMinutes: 45 },
  "letter-wheel-overhead": { difficulty: 6, solveMinutes: 35 },
  "the-sliders-underneath": { difficulty: 5, solveMinutes: 25 },
  "shift-lock-overhead": { difficulty: 8, solveMinutes: 55 },
  "shift-lock-from-the-side": { difficulty: 7, solveMinutes: 40 },
};

async function main() {
  for (const category of extraCategories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        coverImage: category.coverImage,
        active: true,
      },
      create: {
        ...category,
        seoTitle: category.name,
        seoDescription: category.description,
        active: true,
      },
    });
  }

  const wheels = await prisma.category.findUnique({ where: { slug: "mechanical-wheels" } });
  const boards = await prisma.category.findUnique({ where: { slug: "sliding-boards" } });
  const expert = await prisma.category.findUnique({ where: { slug: "expert-challenges" } });

  for (const [slug, meta] of Object.entries(puzzleMeta)) {
    const puzzle = await prisma.puzzle.findUnique({ where: { slug } });
    if (!puzzle) continue;
    let categoryId = puzzle.categoryId;
    if (slug.includes("letter-wheel") && wheels) categoryId = wheels.id;
    if (slug.includes("sliders") && boards) categoryId = boards.id;
    if (slug.includes("shift-lock") && expert) categoryId = expert.id;
    await prisma.puzzle.update({
      where: { id: puzzle.id },
      data: { ...meta, categoryId, published: true, featured: true },
    });
  }

  console.log("Advanced shop categories and puzzle metadata ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
