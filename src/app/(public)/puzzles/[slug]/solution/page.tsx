import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { unlockSolution } from "@/lib/actions/solutions";
import { SolutionGate } from "@/components/site/solution-gate";
import { EmptyNote, PageHeader, PageShell, SectionTitle, SurfaceCard } from "@/components/site/chrome";
import { prisma } from "@/lib/db";
import { SOLUTION_COOKIE } from "@/lib/solution-access";
import type { SlugProps } from "@/lib/page-types";
import { parseVideo } from "@/lib/video";
import { storeButtonClass } from "@/lib/styles";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puzzle = await prisma.puzzle.findUnique({ where: { slug } });
  if (!puzzle) return { title: "Solution", robots: { index: false } };
  return {
    title: `${puzzle.name} solution`,
    description: `Step-by-step solution and video guide for the ${puzzle.name} wooden IQ puzzle.`,
    alternates: { canonical: `/puzzles/${puzzle.slug}/solution` },
  };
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
    <PageShell narrow>
      <p className="text-sm text-[#9a9080]">
        <Link href={`/puzzles/${puzzle.slug}`} className="font-medium text-[#d7cfc2] transition hover:text-[#e8d48a]">
          ← {puzzle.name}
        </Link>
      </p>
      <PageHeader className="mt-4" eyebrow="Guide" title="Solution" text="Step-by-step help when you are ready to see the answer." />

      {!solution ? (
        <div className="mt-8">
          <EmptyNote href={`/puzzles/${puzzle.slug}`} action="Back to puzzle">
            A solution for this puzzle has not been published yet.
          </EmptyNote>
        </div>
      ) : null}

      {solution && !unlocked ? <SolutionGate action={unlockSolution} slug={puzzle.slug} /> : null}

      {solution && unlocked ? (
        <div className="mt-8 space-y-6 sm:mt-10">
          {solution.summary ? <p className="leading-7 text-[#b7aea0]">{solution.summary}</p> : null}
          {solution.steps.length ? (
            <ol className="space-y-4">
              {solution.steps.map((step, index) => (
                <li key={step.id}>
                  <SurfaceCard>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7d766a]">Step {index + 1}</p>
                    <p className="mt-1 font-semibold text-[#f3eee4]">{step.title}</p>
                    <p className="mt-2 text-sm leading-6 text-[#b7aea0]">{step.body}</p>
                  </SurfaceCard>
                </li>
              ))}
            </ol>
          ) : null}
          {video ? (
            <div className="overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-black">
              {video.provider === "file" ? (
                <video controls src={video.embedUrl} className="aspect-video w-full" />
              ) : (
                <iframe className="aspect-video w-full" src={video.embedUrl} title={`${puzzle.name} solution`} allowFullScreen />
              )}
            </div>
          ) : null}
          {solution.pdfUrl ? (
            <a href={`/api/puzzles/${puzzle.slug}/download`} className={storeButtonClass}>
              Download PDF
            </a>
          ) : (
            <p className="text-sm text-[#9a9080]">No PDF is available for this solution yet.</p>
          )}
          {related.length ? (
            <section className="pt-4">
              <SectionTitle title="More solutions" />
              <ul className="space-y-2">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/puzzles/${item.slug}/solution`}
                      className="text-sm font-semibold text-[#e8d48a] transition hover:text-[#f0d56a]"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  );
}