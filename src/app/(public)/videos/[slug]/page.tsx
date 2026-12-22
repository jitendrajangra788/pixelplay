import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VideoCard } from "@/components/site/cards";
import { PageShell, SurfaceCard } from "@/components/site/chrome";
import { prisma } from "@/lib/db";
import type { SlugProps } from "@/lib/page-types";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { excerpt, formatDate } from "@/lib/utils";
import { parseVideo } from "@/lib/video";

type Props = SlugProps;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const video = await prisma.video.findUnique({ where: { slug } });
  if (!video || !video.published) return { title: "Video" };
  return {
    title: video.seoTitle || video.title,
    description: excerpt(video.seoDescription || video.description),
    alternates: { canonical: `/videos/${video.slug}` },
  };
}

export default async function VideoPage({ params }: Props) {
  const { slug } = await params;
  const video = await prisma.video.findUnique({ where: { slug }, include: { category: true } });
  if (!video || !video.published || !video.category.active) notFound();
  const parsed = parseVideo(video.videoUrl);
  const related = await prisma.video.findMany({
    where: { published: true, categoryId: video.categoryId, id: { not: video.id }, category: { active: true } },
    include: { category: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    take: 3,
  });

  return (
    <PageShell>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a227]">
        <Link href="/videos" className="transition hover:text-[#e8d48a]">
          Videos
        </Link>
        <span className="px-2 text-[#8a8276]">/</span>
        <Link href={`/puzzles?category=${encodeURIComponent(video.category.slug)}`} className="transition hover:text-[#e8d48a]">
          {video.category.name}
        </Link>
      </p>
      <h1 className="page-title mt-3 max-w-3xl [text-wrap:balance]">{video.title}</h1>
      <p className="mt-3 text-sm text-[#9a9080]">{formatDate(video.createdAt)}</p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-[#0a0806] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.35)] sm:mt-10 sm:rounded-3xl">
        {parsed?.provider === "file" ? (
          <video controls poster={video.thumbnail || undefined} src={parsed.embedUrl} className="aspect-video w-full" />
        ) : parsed ? (
          <iframe
            className="aspect-video w-full"
            src={parsed.embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <p className="p-8 text-sm text-[#9a9080]">This video URL is not supported. Use YouTube, Vimeo, or a direct .mp4 / .webm file.</p>
        )}
      </div>

      <SurfaceCard className="mt-6 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#f3eee4]">About this film</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#b7aea0] sm:text-base sm:leading-8">{video.description}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href={video.videoUrl} target="_blank" rel="noopener noreferrer" className={storeButtonClass}>
            Open original
          </a>
          <Link href="/videos" className={storeGhostClass}>
            Browse more videos
          </Link>
        </div>
      </SurfaceCard>

      {related.length ? (
        <section className="mt-12 sm:mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c9a227]">More to watch</p>
              <h2 className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold tracking-tight text-[#f3eee4]">
                In {video.category.name}
              </h2>
            </div>
            <Link href={`/videos?category=${video.category.slug}`} className="text-sm font-semibold text-[#e8d48a] underline-offset-4 hover:underline">
              View category →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <VideoCard
                key={item.id}
                href={`/videos/${item.slug}`}
                title={item.title}
                category={item.category.name}
                image={item.thumbnail}
                videoUrl={item.videoUrl}
              />
            ))}
          </div>
        </section>
      ) : null}
    </PageShell>
  );
}
