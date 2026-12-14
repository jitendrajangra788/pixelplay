import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

try {
  const iq = await p.category.findUnique({ where: { slug: "iq-puzzles" } });
  if (!iq) throw new Error("iq-puzzles category missing");

  let sub = await p.category.findUnique({ where: { slug: "beginner-boards" } });
  if (!sub) {
    sub = await p.category.create({
      data: {
        name: "Beginner Boards",
        slug: "beginner-boards",
        description: "Easy starter puzzles for first-time solvers.",
        active: true,
        parentId: iq.id,
        sortOrder: 1,
        showOnHome: false,
        coverImage: "/media/puzzle/img_2005.webp",
      },
    });
    console.log("Created subcategory:", sub.slug);
  } else {
    console.log("Subcategory already exists:", sub.slug);
  }

  const puzzle = await p.puzzle.findFirst({
    where: { slug: "letter-wheel-on-its-edge" },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!puzzle) throw new Error("sample puzzle missing");

  const extras = ["/media/puzzle/img_2005.webp", "/media/puzzle/digit-flow.jpg"];
  for (const [index, imageUrl] of extras.entries()) {
    const exists = puzzle.images.some((img) => img.imageUrl === imageUrl);
    if (exists) continue;
    await p.puzzleImage.create({
      data: {
        puzzleId: puzzle.id,
        imageUrl,
        alt: `${puzzle.name} view ${index + 2}`,
        sortOrder: puzzle.images.length + index,
      },
    });
    console.log("Added image:", imageUrl);
  }

  const refreshed = await p.puzzle.findUnique({
    where: { id: puzzle.id },
    include: { images: true },
  });
  console.log("Puzzle images now:", refreshed?.images.length);

  let video = await p.video.findFirst({ where: { slug: "letter-wheel-walkthrough" } });
  if (!video) {
    video = await p.video.create({
      data: {
        title: "Letter Wheel Walkthrough",
        slug: "letter-wheel-walkthrough",
        description: "Quick look at how the letter wheel puzzle moves.",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        thumbnail: "/media/puzzle/img_1995.webp",
        published: true,
        featured: true,
        categoryId: iq.id,
      },
    });
    console.log("Created video:", video.slug);
  } else if (!video.published) {
    video = await p.video.update({ where: { id: video.id }, data: { published: true } });
    console.log("Published existing video:", video.slug);
  } else {
    console.log("Video already exists:", video.slug);
  }

  // Move one puzzle under subcategory to verify public category page
  const under = await p.puzzle.findFirst({ where: { slug: "the-sliders-underneath" } });
  if (under) {
    await p.puzzle.update({ where: { id: under.id }, data: { categoryId: sub.id } });
    console.log("Assigned The sliders underneath -> Beginner Boards");
  }

  console.log("DONE");
} finally {
  await p.$disconnect();
}
