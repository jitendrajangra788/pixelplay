import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const descriptionEn = `Safe Cracker 40 is a highly engaging wooden mathematical brain-teaser puzzle, specially designed and developed by A3 IQ Puzzle. It is made for children, adults, and experienced puzzle lovers who enjoy numerical reasoning, rotating-ring mechanisms, and intellectual challenges.

Inspired by a puzzle concept with historical roots dating back to 1911, this captivating mechanical puzzle uniquely combines mathematical logic with an intricate rotating-ring design.

The puzzle features multiple wooden concentric rings, each carefully marked with different numbers. Every ring can be rotated independently. Specially designed notched layers reveal and hide different numbers as the rings turn.

Each time you rotate a ring, the combination of visible numbers changes. Solving the puzzle requires logical thinking, mathematical ability, concentration, and strategic planning.

Safe Cracker 40 is more than a number puzzle — it is a true test of your patience, precision, and numerical intelligence.`;

const descriptionHi = `Safe Cracker 40 एक बेहद रोचक लकड़ी से बनी गणितीय ब्रेन टीज़र पजल है, जिसे A3 IQ Puzzle द्वारा विशेष रूप से डिजाइन और विकसित किया गया है। यह पजल बच्चों, वयस्कों और अनुभवी पजल प्रेमियों के लिए तैयार की गई है, जिन्हें संख्यात्मक तर्कशक्ति, घूमने वाले रिंग मैकेनिज्म और बौद्धिक चुनौतियों में रुचि है।

1911 से जुड़ी ऐतिहासिक विरासत वाले एक पजल कॉन्सेप्ट से प्रेरित यह आकर्षक मैकेनिकल पजल गणितीय तर्कशक्ति और जटिल रोटेटिंग-रिंग डिजाइन का अनूठा संयोजन प्रस्तुत करती है।

इस पजल में लकड़ी से बने कई गोलाकार रिंग्स (Concentric Rings) दिए गए हैं, जिन पर सावधानीपूर्वक अलग-अलग संख्याएँ अंकित की गई हैं। प्रत्येक रिंग को स्वतंत्र रूप से घुमाया जा सकता है। वहीं, विशेष रूप से डिजाइन की गई नॉच वाली लेयर्स (Notched Layers) रिंग्स के घूमने के साथ अलग-अलग संख्याओं को दिखाती और छिपाती हैं।

हर बार रिंग को घुमाने पर दिखाई देने वाली संख्याओं का संयोजन बदल जाता है। यह पजल एक चुनौतीपूर्ण अनुभव प्रदान करती है, जिसे हल करने के लिए तार्किक सोच, गणितीय क्षमता, एकाग्रता और रणनीतिक योजना की आवश्यकता होती है।

Safe Cracker 40 सिर्फ एक नंबर पजल नहीं है, बल्कि यह आपके धैर्य, सटीकता और संख्यात्मक बुद्धिमत्ता की वास्तविक परीक्षा है।`;

const instructionsEn = `Crack the number code. Make every column add up to 40!

Your ultimate objective is to arrange all rotating rings so that the numbers in all 16 vertical columns add up to exactly 40 at the same time.

Carefully rotate the concentric rings to rearrange the visible numbers until each vertical column forms the correct combination.

As you turn each ring, the specially designed notched layers reveal and hide different numbers, constantly changing the available combinations. Every move matters — rotating one ring can change the numerical combination of several columns at once.

Your challenge is to analyse the arrangement of numbers, find the right sequence of ring rotations, and make all 16 vertical columns sum to exactly 40 at the same time.

16 vertical columns. One target number. Every column sums to 40!`;

const instructionsHi = `संख्याओं का रहस्य सुलझाएँ। प्रत्येक कॉलम का योग 40 बनाएँ!

आपका अंतिम उद्देश्य घूमने वाले सभी रिंग्स को सही तरीके से व्यवस्थित करना है, ताकि सभी 16 वर्टिकल कॉलम में मौजूद संख्याओं का योग एक ही समय में ठीक 40 हो जाए।

इसके लिए आपको गोलाकार रिंग्स को सावधानीपूर्वक घुमाकर दिखाई देने वाली संख्याओं को पुनः व्यवस्थित करना होगा, ताकि प्रत्येक वर्टिकल कॉलम में संख्याओं का सही संयोजन तैयार हो सके।

जैसे-जैसे आप प्रत्येक रिंग को घुमाएँगे, विशेष रूप से डिजाइन की गई नॉच वाली लेयर्स अलग-अलग संख्याओं को दिखाएँगी और छिपाएँगी। इससे उपलब्ध संख्याओं के संयोजन लगातार बदलते रहेंगे। आपका हर मूवमेंट महत्वपूर्ण है, क्योंकि एक बार रिंग घुमाने से एक साथ कई कॉलम के संख्यात्मक संयोजन बदल सकते हैं।

आपकी चुनौती है संख्याओं की व्यवस्था का विश्लेषण करना, रिंग्स को घुमाने का सही क्रम पहचानना और सभी 16 वर्टिकल कॉलम का योग एक ही समय में ठीक 40 प्राप्त करना।

16 वर्टिकल कॉलम। एक लक्ष्य संख्या। प्रत्येक कॉलम का योग 40!`;

const shortEn =
  "Wooden rotating-ring math puzzle — align all 16 vertical columns so each sums to exactly 40.";
const shortHi =
  "लकड़ी की घूमने वाली रिंग मैथ पजल — सभी 16 वर्टिकल कॉलम का योग ठीक 40 बनाएँ।";

async function main() {
  const category =
    (await prisma.category.findFirst({ where: { slug: "iq-puzzles", active: true } })) ||
    (await prisma.category.findFirst({ where: { active: true }, orderBy: { name: "asc" } }));

  if (!category) {
    throw new Error("No active category found. Create a category first.");
  }

  const imageUrl = "/media/puzzle/safe-cracker-40.jpg";
  const data = {
    name: "Safe Cracker 40",
    nameHi: "Safe Cracker 40",
    slug: "safe-cracker-40",
    description: descriptionEn,
    descriptionHi,
    shortDescription: shortEn,
    shortDescriptionHi: shortHi,
    instructionsText: instructionsEn,
    instructionsTextHi: instructionsHi,
    brand: "A3 IQ Puzzle",
    sku: "A3-SAFE-CRACKER-40",
    difficulty: 5,
    solveMinutes: 60,
    priceCents: 249900,
    compareAtCents: 0,
    featured: true,
    published: true,
    seoTitle: "Safe Cracker 40 | A3 IQ Puzzles",
    seoDescription: shortEn,
    focusKeyword: "Safe Cracker 40 puzzle",
    categoryId: category.id,
    featuresText:
      "Multiple wooden concentric rings\nIndependently rotating layers\nNotched reveal/hide number system\nTarget sum challenge of 40 across 16 columns",
    benefitsText:
      "Builds numerical reasoning\nSharpens strategic thinking\nTrains focus and patience\nClassic rotating-ring math challenge",
  };

  const existing = await prisma.puzzle.findUnique({
    where: { slug: "safe-cracker-40" },
    include: { images: true },
  });

  if (existing) {
    await prisma.puzzle.update({
      where: { id: existing.id },
      data: {
        ...data,
        images: existing.images.length
          ? {
              update: {
                where: { id: existing.images[0].id },
                data: { imageUrl, alt: "Safe Cracker 40 wooden rotating ring puzzle" },
              },
            }
          : {
              create: [
                {
                  imageUrl,
                  alt: "Safe Cracker 40 wooden rotating ring puzzle",
                  sortOrder: 0,
                },
              ],
            },
      },
    });
    console.log("Updated Safe Cracker 40:", existing.id);
  } else {
    const created = await prisma.puzzle.create({
      data: {
        ...data,
        images: {
          create: [
            {
              imageUrl,
              alt: "Safe Cracker 40 wooden rotating ring puzzle",
              sortOrder: 0,
            },
          ],
        },
      },
    });
    console.log("Created Safe Cracker 40:", created.id);
  }

  const row = await prisma.puzzle.findUnique({
    where: { slug: "safe-cracker-40" },
    select: {
      id: true,
      slug: true,
      name: true,
      published: true,
      featured: true,
      priceCents: true,
      descriptionHi: true,
      instructionsTextHi: true,
      images: { select: { imageUrl: true } },
    },
  });
  console.log(JSON.stringify(row, null, 2));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
