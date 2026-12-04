import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { unlockSolution } from "@/lib/actions/solutions";
import { SolutionGate } from "@/components/site/solution-gate";
import { prisma } from "@/lib/db";
import { SOLUTION_COOKIE } from "@/lib/solution-access";
import type { SlugProps } from "@/lib/page-types";
import { parseVideo } from "@/lib/video";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({ where: { slug } });
  return { title: puzzle ? `${puzzle.name} solution` : "Solution" };
}

export default async function PuzzleSolutionPage({ params }: Props) {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: {
      category: true,
      solution: { include: { steps: { orderBy: { sortOrder: "asc" } } } },
    },
  });
  if (!puzzle || !puzzle.published || !puzzle.category.active) notFound();
  const solution = puzzle.solution?.published ? puzzle.solution : null;
  const jar = await cookies();
  const email = jar.get(SOLUTION_COOKIE)?.value ?? "";
  const unlocked = !solution?.requireEmail || Boolean(email);
  const related = solution
    ? await prisma.puzzle.findMany({
        where: { published: true, id: { not: puzzle.id }, solution: { is: { published: true } }, category: { active: true } },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { name: true, slug: true },
      })
    : [];
  const video = solution?.videoUrl ? parseVideo(solution.videoUrl) : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-sm text-[#5d6b88]">
        <Link href={`/puzzles/${puzzle.slug}`} className="hover:text-[#9a7428]">{puzzle.name}</Link>
      </p>
      <h1 className="mt-3 font-display text-[1.85rem] font-semibold text-[#172044] sm:text-4xl">Solution</h1>
      {!solution ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[#e1e4ef] bg-white px-5 py-8 text-sm text-[#5d6b88]">
          A solution for this puzzle has not been published yet.
        </p>
      ) : null}
      {solution && !unlocked ? <SolutionGate action={unlockSolution} slug={puzzle.slug} /> : null}
      {solution && unlocked ? (
        <div className="mt-6 space-y-6">
          {solution.summary ? <p className="leading-7 text-[#5d6b88]">{solution.summary}</p> : null}
          {solution.steps.length ? (
            <ol className="space-y-4">
              {solution.steps.map((step) => (
                <li key={step.id} className="rounded-2xl border border-[#e7e9f2] bg-white p-4">
                  <p className="font-semibold text-[#172044]">{step.title}</p>
                  <p className="mt-1 text-sm leading-6 text-[#5d6b88]">{step.body}</p>
                </li>
              ))}
            </ol>
          ) : null}
          {video ? (
            <div className="overflow-hidden rounded-2xl border border-[#e7e9f2] bg-black">
              {video.provider === "file" ? (
                <video controls src={video.embedUrl} className="aspect-video w-full" />
              ) : (
                <iframe className="aspect-video w-full" src={video.embedUrl} title={`${puzzle.name} solution`} allowFullScreen />
              )}
            </div>
          ) : null}
          {solution.pdfUrl ? (
            <a href={`/api/puzzles/${puzzle.slug}/download`} className="inline-flex rounded-full bg-[#c6a15b] px-5 py-2.5 text-sm font-semibold text-white">
              Download PDF
            </a>
          ) : (
            <p className="text-sm text-[#5d6b88]">No PDF has been uploaded for this solution.</p>
          )}
          {related.length ? (
            <div>
              <h2 className="font-display text-2xl text-[#172044]">More solutions</h2>
              <ul className="mt-3 space-y-2">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/puzzles/${item.slug}/solution`} className="text-sm font-semibold text-[#9a7428]">{item.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
