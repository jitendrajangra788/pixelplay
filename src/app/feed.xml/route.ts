import { prisma } from "@/lib/db";
import { isInStock } from "@/lib/inventory";
import { getSettings } from "@/lib/queries";
import { absoluteUrl, plainText, rupees } from "@/lib/seo";

export const dynamic = "force-dynamic";

function xml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Google Merchant Center / Meta catalog product feed (RSS 2.0 + g: namespace).
export async function GET() {
  const [settings, puzzles] = await Promise.all([
    getSettings(),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true }, priceCents: { gt: 0 } },
      include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 10 } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const items = puzzles
    .map((puzzle) => {
      const [main, ...extra] = puzzle.images.map((image) => absoluteUrl(image.imageUrl));
      const onSale = puzzle.compareAtCents > puzzle.priceCents;
      const fields = [
        `<g:id>${xml(puzzle.sku || puzzle.id)}</g:id>`,
        `<g:title>${xml(puzzle.name)}</g:title>`,
        `<g:description>${xml(plainText(puzzle.shortDescription || puzzle.description, 4900))}</g:description>`,
        `<g:link>${xml(absoluteUrl(`/puzzles/${puzzle.slug}`))}</g:link>`,
        main ? `<g:image_link>${xml(main)}</g:image_link>` : "",
        ...extra.map((url) => `<g:additional_image_link>${xml(url)}</g:additional_image_link>`),
        `<g:availability>${isInStock(puzzle) ? "in_stock" : "out_of_stock"}</g:availability>`,
        `<g:price>${rupees(onSale ? puzzle.compareAtCents : puzzle.priceCents)} INR</g:price>`,
        onSale ? `<g:sale_price>${rupees(puzzle.priceCents)} INR</g:sale_price>` : "",
        `<g:condition>new</g:condition>`,
        `<g:brand>${xml(puzzle.brand || settings.siteName)}</g:brand>`,
        /^\d{8,14}$/.test(puzzle.barcode) ? `<g:gtin>${puzzle.barcode}</g:gtin>` : `<g:identifier_exists>no</g:identifier_exists>`,
        puzzle.sku ? `<g:mpn>${xml(puzzle.sku)}</g:mpn>` : "",
        `<g:google_product_category>Toys &amp; Games &gt; Puzzles</g:google_product_category>`,
        `<g:product_type>${xml(puzzle.category.name)}</g:product_type>`,
        `<g:shipping><g:country>IN</g:country><g:price>${rupees(settings.flatShippingCents)} INR</g:price></g:shipping>`,
      ].filter(Boolean);
      return `<item>${fields.join("")}</item>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${xml(settings.siteName)}</title>
<link>${xml(absoluteUrl("/"))}</link>
<description>${xml(plainText(settings.seoDescription, 500))}</description>
${items}
</channel>
</rss>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
