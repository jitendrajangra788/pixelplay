"use client";

import Link from "next/link";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { isInStock, isLowStock } from "@/lib/inventory";
import { formatMoney } from "@/lib/utils";

export function HomeProductCard({ item, tag }: { item: CatalogCard; tag?: string }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);
  const stockable = {
    trackInventory: Boolean(item.trackInventory),
    stockQty: item.stockQty ?? 0,
    allowBackorder: Boolean(item.allowBackorder),
    lowStockAt: item.lowStockAt ?? 5,
  };
  const canBuy = item.kind !== "puzzle" || isInStock(stockable);
  const low = item.kind === "puzzle" && isLowStock(stockable) && canBuy;
  const badge = tag || (item.featured ? "Featured" : low ? "Low stock" : undefined);

  return (
    <article className="group flex h-full flex-col">
      <Link
        href={item.href}
        prefetch
        className="relative block aspect-[5/4] overflow-hidden rounded-xl bg-[#1a1612] ring-1 ring-[#d4af37]/20 transition group-hover:ring-[#d4af37]/45"
      >
        <Cover
          src={item.image}
          alt={item.title}
          quality={80}
          sizes="(min-width: 1024px) 260px, (min-width: 640px) 30vw, 46vw"
          className="transition duration-700 ease-out group-hover:scale-[1.04]"
        />
        {badge ? (
          <span className="absolute left-2.5 top-2.5 inline-flex rounded-full bg-[#1c1f26] px-2.5 py-1 text-[11px] font-medium text-[#e4c65a]">
            {badge}
          </span>
        ) : null}
        {!canBuy ? (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-black/80 px-2.5 py-1 text-center text-[11px] font-semibold text-[#d7cfc2]">
            Out of stock
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col pt-3">
        <Link href={item.href} className="line-clamp-2 text-sm font-medium leading-snug text-[#f3eee4] transition hover:text-[#e8d48a]">
          {item.title}
        </Link>
        {item.priceCents ? <p className="mt-1 text-sm text-[#b7aea0]">{formatMoney(item.priceCents)}</p> : null}
        <button
          type="button"
          disabled={!canBuy}
          onClick={() => {
            if (!canBuy) return;
            shop.addCart(ref);
          }}
          className="mt-3 w-full rounded-md border border-[#d4af37]/35 bg-[#14110e] px-3 py-2.5 text-xs font-semibold uppercase leading-normal tracking-[0.1em] text-[#e8d48a] transition hover:border-[#d4af37]/70 hover:bg-[#c9a227]/10 disabled:cursor-not-allowed disabled:border-white/10 disabled:text-[#7d766a]"
        >
          {!canBuy ? "Out of stock" : inCart ? "In cart" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}
