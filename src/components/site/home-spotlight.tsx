import Link from "next/link";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { formatMoney } from "@/lib/utils";

export function HomeSpotlight({ item }: { item: CatalogCard }) {
  return (
    <article className="home-spotlight">
      <div className="relative grid items-stretch lg:grid-cols-[1.15fr_0.85fr]">
        <Link href={item.href} prefetch className="relative block min-h-[16rem] overflow-hidden sm:min-h-[20rem]">
          <Cover
            src={item.image}
            alt={item.title}
            quality={85}
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="transition duration-700 ease-out hover:scale-[1.03]"
          />
          <span className="absolute left-4 top-4 rounded-full border border-[#d4af37]/40 bg-[#0b0b0b]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e8d48a] backdrop-blur-md">
            Featured pick
          </span>
        </Link>

        <div className="relative z-[1] flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a9080]">{item.category}</p>
          <Link
            href={item.href}
            className="mt-2 font-[family-name:var(--font-syne)] text-[clamp(1.4rem,3vw,2rem)] font-bold tracking-[-0.03em] text-[#f3eee4] transition hover:text-[#e8d48a]"
          >
            {item.title}
          </Link>
          {item.priceCents ? (
            <p className="mt-3 text-lg font-semibold text-[#e8d48a]">{formatMoney(item.priceCents)}</p>
          ) : null}
          <p className="mt-3 max-w-sm text-sm leading-6 text-[#b7aea0]">
            A signature challenge from the A3 shelf — precision craft, premium feel, endless focus.
          </p>
          <Link href={item.href} prefetch className="home-btn-on-dark group mt-6 w-fit">
            View puzzle
            <span aria-hidden="true" className="transition duration-300 group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
