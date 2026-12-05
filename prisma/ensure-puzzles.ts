import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

function usdCentsToInrPaise(cents: number) {
  return Math.round((cents / 100) * 84) * 100;
}

async function main() {
const photos = await prisma.photo.findMany({
  where: { category: { slug: "iq-puzzles", active: true } },
  include: { category: true },
  orderBy: { createdAt: "asc" },
});

const prices = [2495, 2795, 3295, 3495, 2995].map(usdCentsToInrPaise);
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

const priced = await prisma.puzzle.findMany({
  where: { priceCents: { gt: 0, lt: 20000 } },
  select: { id: true, priceCents: true },
});
for (const puzzle of priced) {
  await prisma.puzzle.update({
    where: { id: puzzle.id },
    data: { priceCents: usdCentsToInrPaise(puzzle.priceCents) },
  });
}
if (priced.length) console.log(`Converted ${priced.length} puzzle prices to INR.`);

const orderItems = await prisma.shopOrderItem.findMany({
  where: { priceCents: { gt: 0, lt: 20000 } },
  select: { id: true, orderId: true, priceCents: true },
});
const touchedOrders = new Set<string>();
for (const item of orderItems) {
  await prisma.shopOrderItem.update({
    where: { id: item.id },
    data: { priceCents: usdCentsToInrPaise(item.priceCents) },
  });
  touchedOrders.add(item.orderId);
}
for (const orderId of touchedOrders) {
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) continue;
  const subtotal = order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const shippingCents = order.shippingCents > 0 && order.shippingCents < 20000 ? 49900 : order.shippingCents;
  await prisma.shopOrder.update({
    where: { id: orderId },
    data: { shippingCents, totalCents: subtotal + shippingCents },
  });
}
if (touchedOrders.size) console.log(`Converted ${touchedOrders.size} orders to INR.`);

console.log(`Puzzles created: ${created}`);

const retired = ["open-world", "action-stories", "fantasy-realms", "competitive", "setup-lab", "retro-rooms"];
const retiredRows = await prisma.category.findMany({ where: { slug: { in: retired } }, select: { id: true, slug: true } });
if (retiredRows.length) {
  const retiredIds = retiredRows.map((row) => row.id);
  const puzzleShelf = await prisma.category.findUnique({ where: { slug: "iq-puzzles" }, select: { id: true } });
  if (puzzleShelf) {
    await prisma.puzzle.updateMany({ where: { categoryId: { in: retiredIds } }, data: { categoryId: puzzleShelf.id } });
  }
  const puzzlesLeft = await prisma.puzzle.count({ where: { categoryId: { in: retiredIds } } });
  if (puzzlesLeft === 0) {
    await prisma.video.deleteMany({ where: { categoryId: { in: retiredIds } } });
    await prisma.photo.deleteMany({ where: { categoryId: { in: retiredIds } } });
    await prisma.blog.deleteMany({ where: { categoryId: { in: retiredIds } } });
    await prisma.gameLink.deleteMany({ where: { categoryId: { in: retiredIds } } });
    await prisma.category.deleteMany({ where: { id: { in: retiredIds } } });
    console.log(`Removed categories: ${retiredRows.map((row) => row.slug).join(", ")}`);
  } else {
    await prisma.category.updateMany({ where: { id: { in: retiredIds } }, data: { active: false } });
    console.log(`Hid categories: ${retiredRows.map((row) => row.slug).join(", ")}`);
  }
}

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

const demoEmail = "demo@a3iq.gg";
const demoHash = await bcrypt.hash("Demo@12345", 10);
await prisma.user.upsert({
  where: { email: demoEmail },
  update: {
    name: "Demo Customer",
    phone: "+91 98765 43210",
    address: "12 Puzzle Lane, Andheri West, Mumbai 400053",
    passwordHash: demoHash,
  },
  create: {
    email: demoEmail,
    name: "Demo Customer",
    phone: "+91 98765 43210",
    address: "12 Puzzle Lane, Andheri West, Mumbai 400053",
    passwordHash: demoHash,
  },
});
console.log("Demo customer ready:", demoEmail);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
