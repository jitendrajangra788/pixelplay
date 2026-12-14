import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const updates = [
  { slug: "digit-flow", imageUrl: "/media/puzzle/digit-flow.jpg", alt: "Digit Flow wooden sliding puzzle" },
  { slug: "safe-cracker-40", imageUrl: "/media/puzzle/safe-cracker-40.jpg", alt: "Safe Cracker 40 wooden rotating ring puzzle" },
];

for (const item of updates) {
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug: item.slug },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  if (!puzzle?.images[0]) {
    console.log("missing", item.slug);
    continue;
  }
  await prisma.puzzleImage.update({
    where: { id: puzzle.images[0].id },
    data: { imageUrl: item.imageUrl, alt: item.alt },
  });
  console.log(item.slug, "->", item.imageUrl);
}

await prisma.$disconnect();
