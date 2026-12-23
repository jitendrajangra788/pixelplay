"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { PriceInline } from "@/components/site/price";
import { useShop } from "@/components/site/shop-provider";
import { isInStock, isLowStock } from "@/lib/inventory";
import { discountPercent } from "@/lib/utils";

export function ProductCard({ item }: { item: CatalogCard }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);
  const saved = shop.has("wishlist", ref);
  const [added, setAdded] = useState(false);
  const mrpCents = item.compareAtCents && item.priceCents && item.compareAtCents > item.priceCents ? item.compareAtCents : 0;
  const off = mrpCents ? discountPercent(item.priceCents ?? 0, mrpCents) : 0;
  const stockable = {
    trackInventory: Boolean(item.trackInventory),
    stockQty: item.stockQty ?? 0,
    allowBackorder: Boolean(item.allowBackorder),
    lowStockAt: item.lowStockAt ?? 5,
  };
  const priced = Boolean(item.priceCents);
  const canBuy = priced && (item.kind !== "puzzle" || isInStock(stockable));
  const low = item.kind === "puzzle" && isLowStock(stockable) && canBuy;
  const stockLabel = !canBuy ? "Out of stock" : low ? `Only ${stockable.stockQty} left` : "In stock";

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);

  return (
    <article className="product-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#151515] transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/50 hover:shadow-[0_20px_44px_-30px_rgba(212,175,55,0.45)]">
      <div className="relative">
        <Link
          href={item.href}
          prefetch
          aria-label={item.title}
          className="relative block aspect-square overflow-hidden bg-[#1d1d1d] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
        >
          <Cover
            src={item.image}
            alt={item.title}
            quality={75}
            sizes="(min-width: 1280px) 290px, (min-width: 768px) 30vw, 46vw"
            className="product-card-media transition duration-700 ease-out group-hover:scale-[1.04]"
          />
        </Link>
        {off ? (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#14110a] sm:text-[11px]">
            {off}% OFF
          </span>
        ) : null}
        {item.kind === "puzzle" ? (
          <button
            type="button"
            onClick={() => shop.toggleWish(ref)}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`}
            className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border bg-[#08090B]/80 backdrop-blur-sm transition hover:border-[#D4AF37] hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] sm:h-9 sm:w-9 ${
              saved ? "border-[#D4AF37] text-[#D4AF37]" : "border-[#D4AF37]/40 text-[#F5F3EB]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
            </svg>
          </button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-2.5 sm:p-4">
        <p className="truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-[#D4AF37] sm:text-[10px] sm:tracking-[0.14em]">{item.category}</p>
        <Link
          href={item.href}
          prefetch
          className="mt-1 line-clamp-2 min-h-[2.75em] break-words text-[13px] font-semibold leading-snug text-[#F5F3EB] transition hover:text-[#D4AF37] sm:text-[0.95rem]"
        >
          {item.title}
        </Link>

        <div className="mt-auto pt-2.5">
          {priced ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 leading-none">
              <PriceInline cents={item.priceCents ?? 0} className="text-[15px] text-[#F5F3EB] sm:text-lg" />
              {mrpCents ? (
                <span className="inline-flex items-baseline gap-1.5">
                  <PriceInline cents={mrpCents} className="text-[11px] font-normal text-[#8a8276] line-through decoration-[#8a8276]/80 sm:text-xs" />
                  <span className="text-[11px] font-semibold text-emerald-400/90 sm:text-xs">{off}% off</span>
                </span>
              ) : null}
            </div>
          ) : null}
          {item.kind === "puzzle" ? (
            <p className={`mt-1.5 text-[11px] font-medium ${!canBuy ? "text-[#a39d92]" : low ? "text-[#e8a54b]" : "text-emerald-400/90"}`}>{stockLabel}</p>
          ) : null}
        </div>

        {priced ? (
          <button
            type="button"
            disabled={!canBuy}
            onClick={() => {
              if (!canBuy) return;
              shop.addCart(ref);
              setAdded(true);
            }}
            className="product-card-cta mt-2.5 inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-2 text-xs font-semibold text-[#14110a] transition hover:bg-[#e2c14f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#151515] disabled:cursor-not-allowed disabled:bg-[#2a2a2a] disabled:text-[#a39d92] sm:mt-3 sm:h-10 sm:gap-2 sm:text-sm"
          >
            {canBuy ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.5a1.5 1.5 0 0 0 1.4-1.1L20.5 8H6.6" />
                <circle cx="9.5" cy="19.5" r="1.2" fill="currentColor" />
                <circle cx="17" cy="19.5" r="1.2" fill="currentColor" />
              </svg>
            ) : null}
            <span className="truncate">{!canBuy ? "Out of stock" : added ? "Added" : inCart ? "Add more" : "Add to Cart"}</span>
          </button>
        ) : (
          <Link
            href={item.href}
            className="product-card-cta mt-2.5 inline-flex h-9 w-full shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/40 px-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/10 sm:mt-3 sm:h-10 sm:text-sm"
          >
            View
          </Link>
        )}
      </div>
    </article>
  );
}
