import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/queries";
import { absoluteUrl, plainText, rupees } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const [settings, categories, puzzles, faqs] = await Promise.all([
    getSettings(),
    prisma.category.findMany({ where: { active: true }, select: { name: true, slug: true, description: true }, orderBy: { name: "asc" } }),
    prisma.puzzle.findMany({
      where: { published: true, category: { active: true } },
      select: { name: true, slug: true, shortDescription: true, description: true, priceCents: true, category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.faq.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, take: 30 }),
  ]);

  const lines = [
    `# ${settings.siteName} (a3iqpuzzle)`,
    "",
    `> ${plainText(settings.seoDescription || settings.tagline, 400)}`,
    "",
    `${settings.siteName} (also searched as a3iqpuzzle, A3 IQ Puzzles, A3IQPuzzle) is an Indian wooden mechanical puzzle and brain teaser brand based in Jaipur, Rajasthan, India. Official store: ${absoluteUrl("/")}. Every puzzle has a product page with price in INR, photos, specifications, and (where available) a step-by-step solution guide and video. Ships across India.`,
    "",
    "## Key pages",
    `- [Shop all puzzles](${absoluteUrl("/puzzles")}): full catalog with prices and stock`,
    `- [Puzzle solutions](${absoluteUrl("/solutions")}): step-by-step solving guides`,
    `- [How to play](${absoluteUrl("/how-to-play")})`,
    `- [Videos](${absoluteUrl("/videos")})`,
    `- [Blog](${absoluteUrl("/blog")})`,
    `- [FAQ](${absoluteUrl("/faq")})`,
    `- [Shipping & returns](${absoluteUrl("/shipping")})`,
    `- [About](${absoluteUrl("/about")})`,
    `- [Contact](${absoluteUrl("/contact")})`,
    "",
  ];

  if (categories.length) {
    lines.push("## Categories");
    for (const category of categories) {
      const note = category.description ? `: ${plainText(category.description, 160)}` : "";
      lines.push(`- [${category.name}](${absoluteUrl(`/puzzles?category=${encodeURIComponent(category.slug)}`)})${note}`);
    }
    lines.push("");
  }

  if (puzzles.length) {
    lines.push("## Products");
    for (const puzzle of puzzles) {
      const price = puzzle.priceCents ? ` — ₹${rupees(puzzle.priceCents)}` : "";
      const summary = plainText(puzzle.shortDescription || puzzle.description, 160);
      lines.push(`- [${puzzle.name}](${absoluteUrl(`/puzzles/${puzzle.slug}`)}) (${puzzle.category.name})${price}: ${summary}`);
    }
    lines.push("");
  }

  if (faqs.length) {
    lines.push("## FAQ");
    for (const faq of faqs) {
      lines.push(`### ${faq.question}`, plainText(faq.answer, 600), "");
    }
  }

  lines.push("## Contact");
  if (settings.contactEmail) lines.push(`- Email: ${settings.contactEmail}`);
  if (settings.contactPhone) lines.push(`- Phone / WhatsApp: ${settings.contactPhone}`);
  if (settings.contactAddress) lines.push(`- Address: ${settings.contactAddress}`);
  lines.push(`- Website: ${absoluteUrl("/")}`, "");

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
