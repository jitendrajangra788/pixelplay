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
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-navy-800">
        <Cover src={image} alt="" className="transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
        <p className="media-label absolute bottom-3 left-3 text-xs font-medium uppercase tracking-[0.16em] text-white/80">{meta}</p>
      </div>
      <h3 className="mt-4 font-display text-xl font-semibold text-white transition group-hover:text-accent-soft">{name}</h3>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{description}</p>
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
    <Link href={href} className="group block h-full rounded-2xl border border-neutral-200 bg-white p-2 transition hover:-translate-y-0.5 hover:border-[#c9a227]/45 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]">
      <div className={`relative overflow-hidden rounded-xl bg-[#f3eee6] ${large ? "aspect-[16/9]" : "aspect-video"}`}>
        <Cover src={poster} alt="" className="transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/5" />
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1c1f26] shadow-lg transition group-hover:scale-105">
          <svg viewBox="0 0 20 20" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M6 4.5v11l9-5.5-9-5.5Z" />
          </svg>
        </span>
      </div>
      <div className="px-1.5 pb-1.5 pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a7b1f]">{category}</p>
        <h3 className={`mt-1 font-semibold tracking-tight text-neutral-950 ${large ? "text-2xl" : "text-lg"}`}>{title}</h3>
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
}: {
  href: string;
  title: string;
  excerpt: string;
  category: string;
  image?: string | null;
  date: Date | string;
}) {
  return (
    <Link href={href} className="group block h-full">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
        <Cover src={image} alt="" className="transition duration-500 group-hover:scale-105" />
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
        {category} · {formatDate(date)}
      </p>
      <h3 className="mt-2 text-xl font-semibold tracking-tight text-black transition group-hover:opacity-70">{title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-neutral-500">{excerpt}</p>
      <span className="mt-4 inline-block text-sm text-neutral-500 transition group-hover:text-black">Read more →</span>
    </Link>
  );
}
