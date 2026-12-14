import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const row = await prisma.puzzle.findUnique({
  where: { slug: "digit-flow" },
  include: { images: { orderBy: { sortOrder: "asc" } } },
});
console.log(JSON.stringify(row?.images, null, 2));
await prisma.$disconnect();
