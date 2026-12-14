import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const faqs = [
  {
    question: "How long does shipping take?",
    answer:
      "Orders are packed after payment confirms. Delivery time depends on your pincode — check Shipping & returns for the current flat shipping rate and what to expect after dispatch.",
    sortOrder: 10,
    active: true,
  },
  {
    question: "Do you include solutions with the puzzles?",
    answer:
      "Many puzzles have a published solution on their product page once you own them or when the studio has released it. If a solution is not listed yet, contact us with your order number.",
    sortOrder: 20,
    active: true,
  },
  {
    question: "Can I return or exchange a puzzle?",
    answer:
      "Unused items in original condition can be returned within the window on our Shipping & returns page. Open a return request from your order or write to the studio with photos if something arrived damaged.",
    sortOrder: 30,
    active: true,
  },
  {
    question: "Do I need an account to buy?",
    answer:
      "Yes. Sign in (or create a free account) to add puzzles to your cart and check out. That keeps your orders, address, and order status in one place.",
    sortOrder: 40,
    active: true,
  },
  {
    question: "How do I track my order?",
    answer:
      "After you place an order, open My orders from your account. Status updates there as we move from paid to packing, shipped, and delivered.",
    sortOrder: 50,
    active: true,
  },
  {
    question: "Still stuck — how do I reach you?",
    answer:
      "Use the Contact page with your name, email, and order number if you have one. Messages land in the studio inbox and we reply from the contact email on the site.",
    sortOrder: 60,
    active: true,
  },
];

async function main() {
  await prisma.faq.deleteMany();
  await prisma.faq.createMany({ data: faqs });
  const count = await prisma.faq.count({ where: { active: true } });
  console.log(`Refreshed FAQs. Active on /faq: ${count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
