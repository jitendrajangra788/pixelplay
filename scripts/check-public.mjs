import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const base = process.env.CHECK_BASE || "http://localhost:3000";

async function hit(path) {
  const started = Date.now();
  try {
    const res = await fetch(`${base}${path}`, { redirect: "manual" });
    return { path, status: res.status, ms: Date.now() - started, ok: res.status >= 200 && res.status < 400 };
  } catch (error) {
    return { path, status: 0, ms: Date.now() - started, ok: false, error: String(error) };
  }
}

const cats = await prisma.category.findMany({
  select: {
    name: true,
    slug: true,
    active: true,
    parentId: true,
    _count: { select: { puzzles: true, children: true } },
  },
  orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
});

const puzzles = await prisma.puzzle.findMany({
  select: {
    name: true,
    slug: true,
    published: true,
    priceCents: true,
    category: { select: { name: true, slug: true, active: true } },
  },
  orderBy: { updatedAt: "desc" },
  take: 12,
});

const published = puzzles.filter((row) => row.published);
const activeCats = cats.filter((row) => row.active);
const roots = activeCats.filter((row) => !row.parentId);
const children = activeCats.filter((row) => row.parentId);

const paths = [
  "/",
  "/categories",
  "/puzzles",
  "/checkout",
  "/cart",
  "/admin/login",
  "/admin/categories",
  "/admin/puzzles",
  "/admin/puzzles/new",
  "/admin/categories/new",
  ...roots.slice(0, 5).map((row) => `/categories/${row.slug}`),
  ...children.slice(0, 5).map((row) => `/categories/${row.slug}`),
  ...published.slice(0, 5).map((row) => `/puzzles/${row.slug}`),
];

const results = [];
for (const path of paths) {
  results.push(await hit(path));
}

const broken = results.filter((row) => !row.ok);
const inactiveWithPublicRisk = cats.filter((row) => !row.active && row._count.puzzles > 0);
const publishedNoCategory = published.filter((row) => !row.category);
const publishedInactiveCategory = published.filter((row) => row.category && !row.category.active);

console.log(
  JSON.stringify(
    {
      summary: {
        categories: cats.length,
        activeCategories: activeCats.length,
        rootCategories: roots.length,
        childCategories: children.length,
        samplePublished: published.length,
        httpChecked: results.length,
        httpFailed: broken.length,
      },
      categories: cats.map((row) => ({
        name: row.name,
        slug: row.slug,
        active: row.active,
        parent: Boolean(row.parentId),
        puzzles: row._count.puzzles,
        children: row._count.children,
      })),
      samplePuzzles: puzzles.map((row) => ({
        name: row.name,
        slug: row.slug,
        published: row.published,
        priceCents: row.priceCents,
        category: row.category?.name || null,
        categoryActive: row.category?.active ?? null,
      })),
      warnings: {
        inactiveWithPublicRisk,
        publishedNoCategory,
        publishedInactiveCategory,
      },
      http: results,
      broken,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();
process.exit(broken.length ? 1 : 0);
