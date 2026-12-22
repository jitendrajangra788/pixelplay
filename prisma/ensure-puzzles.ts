import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function usdCentsToInrPaise(cents: number) {
  return Math.round((cents / 100) * 84) * 100;
}

async function main() {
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

const aboutSettings = await prisma.setting.findUnique({ where: { id: "site" }, select: { aboutBody: true, aboutTitle: true } });
if (aboutSettings?.aboutBody.includes("organizes promotion for games")) {
  await prisma.setting.update({
    where: { id: "site" },
    data: {
      aboutTitle: aboutSettings.aboutTitle === "A3 IQ Puzzles" ? "Puzzles built to make you think." : aboutSettings.aboutTitle,
      aboutBody: [
        "A3 IQ Puzzles is a Jaipur studio creating premium mechanical and logic puzzles — the kind you hold in your hands, turn over, and keep thinking about long after you put them down.",
        "Every puzzle is chosen and refined until the mechanism feels just right: hard enough to challenge you, fair enough to be solved. We photograph each piece ourselves, write honest descriptions, and publish step-by-step solution guides so that stuck never means stuck forever.",
        "Whether you are a seasoned puzzler hunting for your next obsession or looking for a thoughtful gift, we want every A3 puzzle to feel worth the challenge.",
      ].join("\n\n"),
    },
  });
  console.log("Refreshed the About page copy.");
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
