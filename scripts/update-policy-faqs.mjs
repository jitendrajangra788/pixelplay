import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const exchangeAnswer =
  "We do not offer returns or refunds. Exchange only — if a puzzle arrives damaged, incomplete, or wrong, contact us within 7 days with your order number and photos. See Shipping & returns for full details.";

const cashAnswer =
  "No. Payment is online only (UPI, card, netbanking, or wallet at checkout). Cash on delivery and cash payment are not available. Orders ship after online payment is confirmed.";

const returnFaq = await prisma.faq.findFirst({
  where: { question: { contains: "return", mode: "insensitive" } },
});

if (returnFaq) {
  await prisma.faq.update({
    where: { id: returnFaq.id },
    data: {
      question: "Can I return or exchange a puzzle?",
      answer: exchangeAnswer,
      active: true,
    },
  });
  console.log("Updated return/exchange FAQ");
} else {
  await prisma.faq.create({
    data: {
      question: "Can I return or exchange a puzzle?",
      answer: exchangeAnswer,
      sortOrder: 30,
      active: true,
    },
  });
  console.log("Created return/exchange FAQ");
}

const cashFaq = await prisma.faq.findFirst({
  where: {
    OR: [
      { question: { contains: "cash", mode: "insensitive" } },
      { question: { contains: "COD", mode: "insensitive" } },
    ],
  },
});

if (cashFaq) {
  await prisma.faq.update({
    where: { id: cashFaq.id },
    data: {
      question: "Do you accept cash or COD?",
      answer: cashAnswer,
      active: true,
    },
  });
  console.log("Updated cash/COD FAQ");
} else {
  await prisma.faq.create({
    data: {
      question: "Do you accept cash or COD?",
      answer: cashAnswer,
      sortOrder: 35,
      active: true,
    },
  });
  console.log("Created cash/COD FAQ");
}

await prisma.$disconnect();
