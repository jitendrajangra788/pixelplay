import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { SOLUTION_COOKIE } from "@/lib/solution-access";

type Context = { params: Promise<{ slug: string }> };

// Relative Location keeps the visitor on whichever host they came from (localhost, www, apex).
function redirectTo(location: string) {
  return new Response(null, { status: 307, headers: { Location: location } });
}

export async function GET(_request: Request, context: Context) {
  const { slug } = await context.params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { solution: true, category: true },
  });
  const solutionPage = `/puzzles/${encodeURIComponent(slug)}/solution`;
  if (!puzzle || !puzzle.published || !puzzle.category.active || !puzzle.solution?.published || !puzzle.solution.pdfUrl) {
    return redirectTo(solutionPage);
  }

  const jar = await cookies();
  const email = jar.get(SOLUTION_COOKIE)?.value ?? "";
  if (puzzle.solution.requireEmail && !email) {
    return redirectTo(solutionPage);
  }

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  await prisma.download.create({
    data: { puzzleId: puzzle.id, email, userId: user?.id },
  });

  return redirectTo(puzzle.solution.pdfUrl);
}
