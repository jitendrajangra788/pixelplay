"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { isInStock, isLowStock } from "@/lib/inventory";
import { PriceInline } from "@/components/site/price";

export function HomeProductCard({ item, tag }: { item: CatalogCard; tag?: string }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);
  const [added, setAdded] = useState(false);
  const stockable = {
    trackInventory: Boolean(item.trackInventory),
    stockQty: item.stockQty ?? 0,
    allowBackorder: Boolean(item.allowBackorder),
    lowStockAt: item.lowStockAt ?? 5,
  };
  const canBuy = Boolean(item.priceCents) && (item.kind !== "puzzle" || isInStock(stockable));
  const low = item.kind === "puzzle" && isLowStock(stockable) && canBuy;
  const badge = tag || (item.featured ? "Featured" : low ? "Low stock" : undefined);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);

  return (
    <article className="product-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d4af37]/22 bg-[#12100c] shadow-[0_18px_40px_-32px_rgba(0,0,0,0.85)] transition-[border-color,box-shadow,transform] duration-300">
      <Link
        href={item.href}
        prefetch
        aria-label={item.title}
        className="relative block aspect-[5/4] overflow-hidden bg-[#1a1612] outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]"
      >
        <Cover
          src={item.image}
          alt={item.title}
          quality={80}
          sizes="(min-width: 1024px) 260px, (min-width: 640px) 30vw, 46vw"
          className="product-card-media transition duration-700 ease-out"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/55 via-transparent to-transparent opacity-80" />
        {badge ? (
          <span className="absolute left-2.5 top-2.5 inline-flex rounded-full bg-[#1c1f26]/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e4c65a] backdrop-blur-sm sm:text-[11px]">
            {badge}
          </span>
        ) : null}
        {!canBuy ? (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-black/80 px-2.5 py-1 text-center text-[11px] font-semibold text-[#d7cfc2]">
            Out of stock
          </span>
        ) : null}
      </Link>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-3.5">
        <div className="min-w-0 flex-1">
          <Link
            href={item.href}
            prefetch
            className="line-clamp-2 min-h-[2.5rem] font-sans text-sm font-normal leading-snug text-[#f3eee4] transition hover:text-[#e8d48a] hover:underline sm:min-h-[2.75rem] sm:text-[0.95rem]"
          >
            {item.title}
          </Link>
          {item.priceCents ? (
            <p className="mt-1.5">
              <PriceInline cents={item.priceCents} className="text-base text-[#f3eee4]" />
            </p>
          ) : null}
        </div>

        <button
          type="button"
          disabled={!canBuy}
          onClick={() => {
            if (!canBuy) return;
            shop.addCart(ref);
            setAdded(true);
          }}
          className="product-card-cta mt-auto inline-flex h-10 w-full shrink-0 items-center justify-center rounded-lg border border-[#d4af37]/40 bg-[#14110e] px-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#e8d48a] transition hover:border-[#d4af37]/75 hover:bg-[#c9a227]/12 hover:text-[#f0d56a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60 disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-transparent disabled:text-[#8a8276] sm:h-11 sm:px-3 sm:text-xs sm:tracking-[0.12em]"
        >
          {!canBuy ? "Out of stock" : added ? "Added" : inCart ? (
            <>
              <span className="sm:hidden">Add more</span>
              <span className="hidden sm:inline">In cart · Add more</span>
            </>
          ) : (
            "Add to cart"
          )}
        </button>
      </div>
    </article>
  );
}
