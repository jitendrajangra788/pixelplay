"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { PriceInline } from "@/components/site/price";
import { Stars } from "@/components/site/stars";
import { useShop } from "@/components/site/shop-provider";
import { isInStock, isLowStock } from "@/lib/inventory";

export function ProductCard({ item }: { item: CatalogCard }) {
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
  const priced = Boolean(item.priceCents);
  const canBuy = priced && (item.kind !== "puzzle" || isInStock(stockable));
  const low = item.kind === "puzzle" && isLowStock(stockable) && canBuy;

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);

  return (
    <article className="product-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d4af37]/22 bg-[#12100c] p-2.5 shadow-[0_18px_40px_-32px_rgba(0,0,0,0.85)] transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-[#c9a227]/45 hover:shadow-[0_22px_44px_-28px_rgba(201,162,39,0.28)] sm:p-3">
      <Link
        href={item.href}
        prefetch
        aria-label={item.title}
        className="relative block aspect-square overflow-hidden rounded-xl bg-[#1a1612] ring-1 ring-[#d4af37]/15 outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/70"
      >
        <Cover
          src={item.image}
          alt={item.title}
          quality={70}
          sizes="(min-width: 1280px) 320px, (min-width: 768px) 30vw, 90vw"
          className="product-card-media transition duration-700 ease-out group-hover:scale-[1.03]"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/55 via-transparent to-transparent" />
        {item.featured ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#1c1f26]/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e4c65a] backdrop-blur-sm">
            Featured
          </span>
        ) : null}
        {!canBuy ? (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-black/80 px-2.5 py-1 text-center text-[11px] font-semibold text-[#d7cfc2]">
            Out of stock
          </span>
        ) : low ? (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#c9a227] px-2.5 py-1 text-[10px] font-semibold text-[#1c1f26]">
            Low stock
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col px-1.5 pb-1 pt-3">
        <p className="truncate text-[11px] font-medium text-[#9a9080]">{item.category}</p>
        <Link
          href={item.href}
          prefetch
          className="mt-1 line-clamp-2 min-h-[2.6rem] break-words font-sans text-[0.95rem] font-normal leading-snug text-[#f3eee4] transition hover:text-[#e8d48a] hover:underline sm:text-[0.98rem]"
        >
          {item.title}
        </Link>
        {item.reviewCount ? (
          <div className="mt-1.5">
            <Stars value={item.rating} count={item.reviewCount} compact />
          </div>
        ) : null}

        <div className="mt-auto flex flex-col gap-2.5 pt-3">
          {item.priceCents ? (
            <PriceInline cents={item.priceCents} className="text-[1.15rem] text-[#f3eee4]" />
          ) : null}
          {priced ? (
            <>
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => {
                  if (!canBuy) return;
                  shop.addCart(ref);
                  setAdded(true);
                }}
                className="product-card-cta inline-flex h-10 w-full shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-3 text-xs font-semibold text-[#1a1408] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/70 disabled:cursor-not-allowed disabled:from-[#3a352c] disabled:to-[#3a352c] disabled:text-[#7d766a] sm:h-11 sm:text-sm"
              >
                {!canBuy ? "Unavailable" : added ? "Added" : inCart ? "In cart · Add more" : "Add to cart"}
              </button>
              {added || inCart ? (
                <Link href="/cart" className="text-center text-xs font-medium text-[#c9a227] transition hover:text-[#e8d48a]">
                  View cart →
                </Link>
              ) : null}
            </>
          ) : (
            <Link
              href={item.href}
              className="product-card-cta inline-flex h-10 w-full shrink-0 items-center justify-center rounded-full border border-[#d4af37]/35 bg-transparent px-3 text-xs font-semibold text-[#e8d48a] transition hover:bg-white/5 sm:h-11 sm:text-sm"
            >
              View
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
