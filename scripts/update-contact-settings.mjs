import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const data = {
  siteName: "A3 IQ Puzzle",
  seoTitle: "A3 IQ Puzzle",
  contactEmail: "a3iqpuzzle@gmail.com",
  contactPhone: "+91 6367964540",
  contactAddress:
    "Plot no.852, Village Muhana, near Vishwakarma underpass, Ring road, Teh. Sanganer, District Jaipur, Rajasthan-302029, India",
  facebook: "https://www.facebook.com/share/1CVpP16kAc/?mibextid=wwXIfr",
  instagram: "https://www.instagram.com/a3iqpuzzle",
  youtube: "",
  twitter: "",
  discord: "https://wa.me/916367964540",
  orderNotifyEmail: "a3iqpuzzle4540@gmail.com",
  shippingPolicy:
    "Orders ship after online payment is confirmed. Cash on delivery (COD) and cash payment are not accepted.",
  returnsPolicy:
    "No returns or refunds. Exchange only if the puzzle arrives damaged, incomplete, or wrong — contact us within 7 days of delivery with your order number and photos. Change-of-mind and opened packaging without a defect are not eligible.",
};

const row = await prisma.setting.upsert({
  where: { id: "site" },
  update: data,
  create: {
    id: "site",
    siteName: "A3 IQ Puzzle",
    tagline: "Challenge · Solve · Evolve",
    heroEyebrow: "Wooden puzzles",
    heroTitle: "Shift Lock and the letter wheel.",
    heroSubtitle: "Numbered tiles on a locked track, and a round wooden wheel of letters.",
    heroImage: "/media/puzzle/img_1937.webp",
    aboutTitle: "A studio library, not a leaderboard.",
    aboutBody: "A3 IQ Puzzle is a shop for wooden IQ puzzles.",
    aboutImage: "/media/puzzle/img_1995.webp",
    seoTitle: "A3 IQ Puzzle",
    seoDescription: "Wooden IQ puzzles to challenge, solve, and evolve.",
    seoKeywords: "IQ puzzles, wooden puzzles, A3 IQ Puzzle",
    ...data,
  },
  select: {
    siteName: true,
    seoTitle: true,
    contactEmail: true,
    contactPhone: true,
    contactAddress: true,
    instagram: true,
    facebook: true,
    discord: true,
    orderNotifyEmail: true,
    shippingPolicy: true,
    returnsPolicy: true,
  },
});

console.log(JSON.stringify(row, null, 2));
await prisma.$disconnect();
