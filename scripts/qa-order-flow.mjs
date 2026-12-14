import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

try {
  const puzzle = await p.puzzle.findFirst({
    where: { published: true, category: { active: true }, priceCents: { gt: 0 } },
    include: { images: true, category: true },
  });
  if (!puzzle) throw new Error("No sellable puzzle");

  const email = `qa-order-${Date.now()}@example.com`;
  const shippingCents = 99;
  const order = await p.shopOrder.create({
    data: {
      email,
      shippingName: "QA Tester",
      phone: "+91 99999 00000",
      address1: "12 QA Lane",
      city: "Mumbai",
      region: "MH",
      postalCode: "400001",
      country: "IN",
      shippingCents,
      discountCents: 0,
      totalCents: puzzle.priceCents + shippingCents,
      status: "pending",
      items: {
        create: [
          {
            puzzleId: puzzle.id,
            title: puzzle.name,
            quantity: 1,
            priceCents: puzzle.priceCents,
          },
        ],
      },
    },
    include: { items: true },
  });

  const paid = await p.shopOrder.update({
    where: { id: order.id },
    data: {
      status: "paid",
      paidAt: new Date(),
      paymentMethod: "card",
      paymentBrand: "Visa",
      paymentLast4: "4242",
    },
    include: { items: true },
  });

  const confirmation = await p.shopOrder.findUnique({
    where: { accessToken: paid.accessToken },
    include: { items: true },
  });

  console.log(
    JSON.stringify(
      {
        ok: Boolean(confirmation && confirmation.items.length === 1 && confirmation.status === "paid"),
        puzzle: { name: puzzle.name, slug: puzzle.slug, images: puzzle.images.length, category: puzzle.category.name },
        order: {
          id: paid.id,
          status: paid.status,
          totalCents: paid.totalCents,
          items: paid.items.length,
          accessToken: paid.accessToken,
          confirmationUrl: `/checkout/confirmation/${paid.accessToken}`,
        },
      },
      null,
      2,
    ),
  );
} finally {
  await p.$disconnect();
}
