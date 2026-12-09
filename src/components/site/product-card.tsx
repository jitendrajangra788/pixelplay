"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { isInStock, isLowStock } from "@/lib/inventory";
import { formatMoney } from "@/lib/utils";

export function ProductCard({ item }: { item: CatalogCard }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);
  const [notice, setNotice] = useState(false);
  const stockable = {
    trackInventory: Boolean(item.trackInventory),
    stockQty: item.stockQty ?? 0,
    allowBackorder: Boolean(item.allowBackorder),
    lowStockAt: item.lowStockAt ?? 5,
  };
  const canBuy = item.kind !== "puzzle" || isInStock(stockable);
  const low = item.kind === "puzzle" && isLowStock(stockable) && canBuy;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-200/80 bg-white p-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.35)]">
      <Link href={item.href} className="relative block aspect-square overflow-hidden rounded-xl bg-[#f3eee6]">
        <Cover
          src={item.image}
          alt={item.title}
          quality={75}
          sizes="(min-width: 1280px) 320px, (min-width: 768px) 30vw, 45vw"
        />
        {item.featured ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#1c1f26] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e4c65a]">
            Featured
          </span>
        ) : null}
        {!canBuy ? (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-white/95 px-2.5 py-1 text-center text-[11px] font-semibold text-neutral-700">
            Out of stock
          </span>
        ) : low ? (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#c9a227] px-2.5 py-1 text-[10px] font-semibold text-[#1c1f26]">
            Low stock
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">{item.category}</p>
        <Link href={item.href} className="mt-1 line-clamp-2 text-base font-semibold text-black hover:opacity-70">
          {item.title}
        </Link>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 sm:gap-3">
          {item.priceCents ? <p className="text-sm font-semibold text-black">{formatMoney(item.priceCents)}</p> : <span />}
          <button
            type="button"
            disabled={!canBuy}
            onClick={() => {
              if (!canBuy) return;
              shop.addCart(ref);
              setNotice(true);
            }}
            className="rounded-full bg-black px-3.5 py-2 text-xs font-medium text-[#fff] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 sm:px-4 sm:text-sm"
          >
            {!canBuy ? "Unavailable" : inCart ? "In cart" : "Add to Cart"}
          </button>
        </div>
        {notice || inCart ? (
          <Link href="/cart" className="mt-2 text-xs font-medium text-[#9a7b1f] hover:text-black">
            View cart →
          </Link>
        ) : null}
      </div>
    </article>
  );
}
