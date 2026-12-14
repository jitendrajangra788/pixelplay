import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

function ok(label, pass, detail = "") {
  console.log(`${pass ? "PASS" : "FAIL"} | ${label}${detail ? ` — ${detail}` : ""}`);
}

try {
  const cats = await p.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      children: { select: { id: true, name: true, slug: true, active: true } },
      parent: { select: { name: true, slug: true } },
      _count: { select: { puzzles: true, photos: true, videos: true, children: true } },
    },
  });

  const roots = cats.filter((c) => !c.parentId);
  const subs = cats.filter((c) => c.parentId);
  ok("Categories exist", cats.length > 0, `${cats.length} total, ${roots.length} root, ${subs.length} sub`);
  ok("Active categories for public", cats.some((c) => c.active), `${cats.filter((c) => c.active).length} active`);

  for (const c of cats) {
    console.log(
      `  - ${c.parent ? `${c.parent.name} > ` : ""}${c.name} [${c.active ? "active" : "inactive"}] puzzles=${c._count.puzzles} photos=${c._count.photos} videos=${c._count.videos} children=${c._count.children}`,
    );
  }

  const puzzles = await p.puzzle.findMany({
    include: {
      category: { select: { name: true, active: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { imageUrl: true, sortOrder: true } },
      solution: { select: { published: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  ok("Puzzles exist", puzzles.length > 0, `${puzzles.length} total`);
  ok(
    "Published puzzles on active categories",
    puzzles.some((x) => x.published && x.category.active),
    `${puzzles.filter((x) => x.published && x.category.active).length} public-ready`,
  );

  const multi = puzzles.filter((x) => x.images.length > 1);
  const single = puzzles.filter((x) => x.images.length === 1);
  const none = puzzles.filter((x) => x.images.length === 0);
  ok("Multiple photos supported", multi.length > 0 || puzzles.length === 0, `${multi.length} with 2+ images, ${single.length} with 1, ${none.length} with 0`);

  for (const pz of puzzles) {
    const urls = pz.images.map((i) => i.imageUrl).join(", ");
    console.log(`  - ${pz.name} | ${pz.published ? "pub" : "draft"} | ${pz.category.name} | ₹${(pz.priceCents / 100).toFixed(0)} | images=${pz.images.length} | ${urls.slice(0, 120)}`);
  }

  const photos = await p.photo.findMany({
    include: { category: { select: { name: true, active: true } } },
    take: 20,
  });
  ok("Gallery photos", photos.length > 0, `${photos.length} listed, ${photos.filter((x) => x.published).length} published`);

  const videos = await p.video.findMany({
    include: { category: { select: { name: true, active: true } } },
  });
  ok("Videos exist", videos.length > 0, `${videos.length} total, ${videos.filter((x) => x.published).length} published`);
  for (const v of videos.slice(0, 8)) {
    console.log(`  - ${v.title} | ${v.published ? "pub" : "draft"} | ${v.category.name} | ${v.videoUrl?.slice(0, 80)}`);
  }

  const orders = await p.shopOrder.findMany({
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  ok("Orders exist", orders.length > 0, `${orders.length} recent`);
  ok(
    "Orders have line items",
    orders.every((o) => o.items.length > 0),
    orders.map((o) => `${o.id.slice(0, 8)}:${o.status}:${o.items.length}items:₹${(o.totalCents / 100).toFixed(0)}`).join(" | "),
  );

  const publicPuzzles = await p.puzzle.count({ where: { published: true, category: { active: true } } });
  ok("Public shop has products", publicPuzzles > 0, `${publicPuzzles} sellable`);
} finally {
  await p.$disconnect();
}
