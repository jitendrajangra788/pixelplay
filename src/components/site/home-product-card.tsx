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
      <Link href={item.href} prefetch className="relative block aspect-[5/4] overflow-hidden rounded-xl bg-[#efe8dc]">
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
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-white/95 px-2.5 py-1 text-center text-[11px] font-semibold text-neutral-700">
            Out of stock
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col pt-3">
        <Link href={item.href} className="line-clamp-2 text-sm font-medium leading-snug text-neutral-950 transition hover:opacity-70">
          {item.title}
        </Link>
        {item.priceCents ? <p className="mt-1 text-sm text-neutral-600">{formatMoney(item.priceCents)}</p> : null}
        <button
          type="button"
          disabled={!canBuy}
          onClick={() => {
            if (!canBuy) return;
            shop.addCart(ref);
          }}
          className="mt-3 w-full rounded-md border border-[#c4b49a] bg-white px-3 py-2 text-xs font-semibold text-neutral-950 transition hover:border-neutral-950 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:text-neutral-400"
        >
          {!canBuy ? "Out of stock" : inCart ? "In cart" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}
