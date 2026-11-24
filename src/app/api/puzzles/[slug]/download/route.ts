import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { SOLUTION_COOKIE } from "@/lib/solution-access";
import { siteUrl } from "@/lib/utils";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: Context) {
  const { slug } = await context.params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { solution: true, category: true },
  });
  if (!puzzle || !puzzle.published || !puzzle.category.active || !puzzle.solution?.published || !puzzle.solution.pdfUrl) {
    return NextResponse.redirect(new URL(`/puzzles/${slug}/solution`, siteUrl()));
  }

  const jar = await cookies();
  const email = jar.get(SOLUTION_COOKIE)?.value ?? "";
  if (puzzle.solution.requireEmail && !email) {
    return NextResponse.redirect(new URL(`/puzzles/${slug}/solution`, siteUrl()));
  }

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  await prisma.download.create({
    data: { puzzleId: puzzle.id, email, userId: user?.id },
  });

  const file = puzzle.solution.pdfUrl.startsWith("http")
    ? puzzle.solution.pdfUrl
    : new URL(puzzle.solution.pdfUrl, siteUrl()).toString();
  return NextResponse.redirect(file);
}
