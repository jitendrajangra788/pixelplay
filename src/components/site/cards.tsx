import Link from "next/link";
import { Cover } from "@/components/site/cover";
import { formatDate } from "@/lib/utils";
import { videoPoster } from "@/lib/video";

export function CategoryCard({
  href,
  name,
  description,
  image,
  meta,
}: {
  href: string;
  name: string;
  description: string;
  image?: string | null;
  meta: string;
}) {
  return (
    <Link href={href} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#14110e]">
        <Cover src={image} alt="" className="transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-transparent to-transparent" />
        <p className="media-label absolute bottom-3 left-3 text-xs font-medium uppercase tracking-[0.16em] text-[#d7cfc2]">{meta}</p>
      </div>
      <h3 className="mt-4 font-display text-xl font-semibold text-[#f3eee4] transition group-hover:text-[#e8d48a]">{name}</h3>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#9a9080]">{description}</p>
    </Link>
  );
}

export function VideoCard({
  href,
  title,
  category,
  image,
  videoUrl,
  large = false,
}: {
  href: string;
  title: string;
  category: string;
  image: string;
  videoUrl: string;
  large?: boolean;
}) {
  const poster = videoPoster(image, videoUrl);
  return (
    <Link href={href} className="group block h-full rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-2 transition hover:-translate-y-0.5 hover:border-[#d4af37]/45 hover:shadow-[0_18px_40px_-28px_rgba(201,162,39,0.35)]">
      <div className={`relative overflow-hidden rounded-xl bg-[#1a1612] ${large ? "aspect-[16/9]" : "aspect-video"}`}>
        <Cover src={poster} alt="" className="transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-black/20 transition group-hover:bg-black/10" />
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#e4c65a] text-[#1a1408] shadow-lg transition group-hover:scale-105">
          <svg viewBox="0 0 20 20" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M6 4.5v11l9-5.5-9-5.5Z" />
          </svg>
        </span>
      </div>
      <div className="px-1.5 pb-1.5 pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c9a227]">{category}</p>
        <h3 className={`mt-1 font-semibold tracking-tight text-[#f3eee4] ${large ? "text-2xl" : "text-lg"}`}>{title}</h3>
      </div>
    </Link>
  );
}

export function BlogCard({
  href,
  title,
  excerpt,
  category,
  image,
  date,
  minutes,
}: {
  href: string;
  title: string;
  excerpt: string;
  category: string;
  image?: string | null;
  date: Date | string;
  minutes?: number;
}) {
  return (
    <Link href={href} className="lux-card group flex h-full flex-col overflow-hidden rounded-2xl">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#14110e]">
        <Cover src={image} alt="" sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="transition duration-700 group-hover:scale-[1.06]" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full border border-[#f0d56a]/40 bg-black/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f0d56a] backdrop-blur">
          {category}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#9a9080]">
          <time dateTime={new Date(date).toISOString()}>{formatDate(date)}</time>
          {minutes ? (
            <>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#d4af37]/60" />
              {minutes} min read
            </>
          ) : null}
        </p>
        <h3 className="mt-2 font-[family-name:var(--font-syne)] text-lg font-bold leading-snug tracking-tight text-[#f3eee4] transition group-hover:text-[#f0d56a] sm:text-xl">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#a69d8f]">{excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-[#d4af37]">
          Read story
          <span aria-hidden="true" className="transition group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </Link>
  );
}
