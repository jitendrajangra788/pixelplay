import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const row = await prisma.setting.findFirst({
  select: { youtube: true, instagram: true, facebook: true, discord: true, twitter: true },
});
console.log(JSON.stringify(row, null, 2));
await prisma.$disconnect();
