import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const descriptionEn = `Digit Flow is an exclusive mechanical sliding puzzle designed and developed by A3 IQ Puzzle. It features an intricate arrangement of eight movable components, creating a challenging and engaging puzzle-solving experience.

The puzzle consists of six white sliding pieces, individually numbered from 1 to 6, along with two additional brown components. Each piece is designed to move within a specially structured track system, requiring careful positioning and coordinated movements.

The unique combination of numbered sliders and additional wooden components creates an engaging mechanical challenge that tests logical reasoning, spatial awareness, precision, patience, and problem-solving skills.

Every component plays an important role in completing the puzzle. Understanding the movement and correct positioning of each piece is essential to achieving the final objective.`;

const descriptionHi = `Digit Flow एक विशेष मैकेनिकल स्लाइडिंग पज़ल है, जिसे A3 IQ Puzzle ने डिज़ाइन और विकसित किया है। इसमें आठ गतिशील हिस्सों का जटिल विन्यास है, जो एक चुनौतीपूर्ण और रोचक पज़ल-सॉल्विंग अनुभव देता है।

इस पज़ल में छह सफेद स्लाइडिंग पीस हैं, जिन पर 1 से 6 तक नंबर अंकित हैं, और दो अतिरिक्त भूरे रंग के हिस्से हैं। प्रत्येक पीस एक विशेष ट्रैक सिस्टम में चलता है, जिसके लिए सावधानीपूर्वक पोज़िशनिंग और समन्वित मूवमेंट की ज़रूरत होती है।

नंबर वाले स्लाइडर्स और अतिरिक्त लकड़ी के हिस्सों का यह अनूठा मिश्रण एक रोचक मैकेनिकल चुनौती बनाता है, जो तार्किक सोच, स्थानिक समझ, सटीकता, धैर्य और समस्या-समाधान कौशल की परीक्षा लेता है।

हर हिस्सा पज़ल पूरा करने में महत्वपूर्ण भूमिका निभाता है। अंतिम लक्ष्य हासिल करने के लिए प्रत्येक पीस की गति और सही स्थिति समझना ज़रूरी है।`;

const instructionsEn = `Arrange the Six Numbers. Position the Two Brown Pieces!

Your ultimate objective is to correctly position all eight movable components within their designated slots.

Begin by manoeuvring the six white numbered sliding pieces (1, 2, 3, 4, 5, and 6) into the six designated slots arranged in two rows: three slots at the top and three slots at the bottom.

Once all six numbered pieces have been successfully positioned, place the two remaining brown components into their designated slots located at the centre, one on the left side and the other on the right side.

Carefully navigate the sliding mechanism, identify the correct sequence of movements, and position each component in its respective location to complete the puzzle.

Six Numbered Pieces. Two Brown Components. Eight Pieces. One Perfect Arrangement.`;

const instructionsHi = `छह नंबरों को व्यवस्थित करें। दो भूरे हिस्सों को सही जगह रखें!

आपका अंतिम उद्देश्य आठों गतिशील हिस्सों को उनके निर्धारित स्लॉट्स में सही तरीके से लगाना है।

सबसे पहले छह सफेद नंबर वाले स्लाइडिंग पीस (1, 2, 3, 4, 5 और 6) को छह निर्धारित स्लॉट्स में लगाएँ — ये दो पंक्तियों में व्यवस्थित हैं: ऊपर तीन स्लॉट्स और नीचे तीन स्लॉट्स।

जब सभी छह नंबर वाले पीस सफलतापूर्वक लग जाएँ, तो बचे हुए दो भूरे हिस्सों को बीच में निर्धारित स्लॉट्स में रखें — एक बाईं ओर और एक दाईं ओर।

स्लाइडिंग मैकेनिज़्म को ध्यान से चलाएँ, सही मूवमेंट क्रम पहचानें, और प्रत्येक हिस्से को उसकी सही जगह पर लगाकर पज़ल पूरा करें।

छह नंबर वाले पीस। दो भूरे हिस्से। आठ पीस। एक सही व्यवस्था।`;

const shortEn =
  "Exclusive mechanical sliding puzzle with six numbered pieces and two brown components — eight pieces, one perfect arrangement.";
const shortHi =
  "छह नंबर वाले पीस और दो भूरे हिस्सों वाला विशेष मैकेनिकल स्लाइडिंग पज़ल — आठ पीस, एक सही व्यवस्था।";

async function main() {
  const category =
    (await prisma.category.findFirst({ where: { slug: "iq-puzzles", active: true } })) ||
    (await prisma.category.findFirst({ where: { active: true }, orderBy: { name: "asc" } }));

  if (!category) {
    throw new Error("No active category found. Create a category first.");
  }

  const imageUrl = "/media/puzzle/digit-flow.jpg";
  const data = {
    name: "Digit Flow",
    nameHi: "Digit Flow",
    slug: "digit-flow",
    description: descriptionEn,
    descriptionHi,
    shortDescription: shortEn,
    shortDescriptionHi: shortHi,
    instructionsText: instructionsEn,
    instructionsTextHi: instructionsHi,
    brand: "A3 IQ Puzzle",
    sku: "A3-DIGIT-FLOW",
    difficulty: 4,
    solveMinutes: 45,
    priceCents: 249900,
    compareAtCents: 0,
    featured: true,
    published: true,
    seoTitle: "Digit Flow | A3 IQ Puzzles",
    seoDescription: shortEn,
    focusKeyword: "Digit Flow sliding puzzle",
    categoryId: category.id,
    featuresText:
      "Six white numbered sliders (1–6)\nTwo brown wooden components\nPrecision track system\nHandcrafted wooden build",
    benefitsText:
      "Builds logical reasoning\nSharpens spatial awareness\nTrains patience and precision\nSatisfying mechanical challenge",
  };

  const existing = await prisma.puzzle.findUnique({
    where: { slug: "digit-flow" },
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
                data: { imageUrl, alt: "Digit Flow wooden sliding puzzle" },
              },
            }
          : {
              create: [{ imageUrl, alt: "Digit Flow wooden sliding puzzle", sortOrder: 0 }],
            },
      },
    });
    console.log("Updated Digit Flow:", existing.id);
  } else {
    const created = await prisma.puzzle.create({
      data: {
        ...data,
        images: {
          create: [{ imageUrl, alt: "Digit Flow wooden sliding puzzle", sortOrder: 0 }],
        },
      },
    });
    console.log("Created Digit Flow:", created.id);
  }

  const row = await prisma.puzzle.findUnique({
    where: { slug: "digit-flow" },
    select: {
      id: true,
      slug: true,
      name: true,
      nameHi: true,
      published: true,
      featured: true,
      priceCents: true,
      categoryId: true,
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
