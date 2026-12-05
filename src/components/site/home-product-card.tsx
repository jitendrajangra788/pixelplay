"use client";

import Link from "next/link";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { formatMoney } from "@/lib/utils";

export function HomeProductCard({ item, tag }: { item: CatalogCard; tag?: string }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);

  return (
    <article className="group flex h-full flex-col rounded-[1.15rem] bg-white p-2.5 ring-1 ring-black/[0.05] transition duration-500 hover:-translate-y-1 hover:ring-black/10 hover:shadow-[0_28px_55px_-34px_rgba(15,15,15,0.45)] sm:rounded-[1.35rem] sm:p-3">
      <Link href={item.href} prefetch className="relative block aspect-square overflow-hidden rounded-[0.95rem] bg-neutral-100 sm:rounded-[1.05rem]">
        <Cover
          src={item.image}
          alt={item.title}
          quality={80}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
          className="transition duration-700 ease-out group-hover:scale-[1.045]"
        />
        {tag ? (
          <span className="absolute left-2.5 top-2.5 inline-flex rounded-full bg-black px-2.5 py-1 text-[11px] font-medium text-[#fff] sm:left-3 sm:top-3">
            {tag}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-3.5 sm:px-1.5 sm:pb-1.5 sm:pt-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400 sm:text-[11px] sm:tracking-[0.16em]">
          {item.category}
        </p>
        <Link
          href={item.href}
          className="mt-1.5 line-clamp-2 font-[family-name:var(--font-syne)] text-[0.98rem] font-semibold leading-snug tracking-tight text-neutral-950 transition hover:opacity-70 sm:text-[1.05rem]"
        >
          {item.title}
        </Link>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 sm:gap-3 sm:pt-5">
          {item.priceCents ? (
            <p className="text-sm font-semibold text-neutral-950">{formatMoney(item.priceCents)}</p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => shop.addCart(ref)}
            className="rounded-full bg-neutral-950 px-3.5 py-2 text-xs font-semibold tracking-wide text-white transition hover:bg-neutral-800 active:scale-[0.98] sm:px-4 sm:py-2.5 sm:text-sm"
          >
            {inCart ? "In cart" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
