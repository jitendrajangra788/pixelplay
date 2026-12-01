"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { Stars } from "@/components/site/stars";
import { useShop } from "@/components/site/shop-provider";
import { formatMoney } from "@/lib/utils";

export function ProductCard({ item }: { item: CatalogCard }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const saved = shop.has("wishlist", ref);
  const inCart = shop.has("cart", ref);
  const [notice, setNotice] = useState(false);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#e7e9f2] bg-white p-2.5 shadow-[0_8px_24px_rgba(23,32,68,0.04)] sm:p-3">
      <div className="relative">
        <Link href={item.href} className="relative block aspect-square overflow-hidden rounded-xl bg-[#f4f5fa]">
          <Cover src={item.image} alt={item.title} sizes="(min-width: 1280px) 16vw, (min-width: 768px) 30vw, 45vw" />
        </Link>
        <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.featured ? "bg-[#c6a15b] text-[#1c1915]" : "bg-emerald-50 text-emerald-800"}`}>
          {item.featured ? "Featured" : "Available"}
        </span>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`}
          onClick={() => shop.toggleWish(ref)}
          className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border bg-white ${saved ? "border-[#9a7428] text-[#9a7428]" : "border-[#e7e9f2] text-[#667190]"}`}
        >
          <Heart filled={saved} />
        </button>
      </div>
      <Link href={item.href} className="mt-3 line-clamp-2 text-sm font-semibold text-[#172044] hover:text-[#9a7428]">
        {item.title}
      </Link>
      <p className="mt-1 text-xs text-[#6b7694]">{item.category}</p>
      {item.blurb ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#5d6b88]">{item.blurb}</p> : null}
      {item.kind === "puzzle" ? <div className="mt-2"><Stars value={item.rating} count={item.reviewCount} /></div> : null}
      {item.priceCents ? <p className="mt-2 text-sm font-semibold text-[#172044]">{formatMoney(item.priceCents)}</p> : null}
      <button
        type="button"
        onClick={() => {
          shop.addCart(ref);
          setNotice(true);
        }}
        className="mt-3 w-full rounded-full bg-[#1c1915] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#3a3228] sm:text-sm"
      >
        {inCart ? "In cart" : "Add to Cart"}
      </button>
      {item.kind === "puzzle" ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href={item.href} className="text-xs font-semibold text-[#9a7428]">View details</Link>
          <Link href={`${item.href}/solution`} className="text-xs font-semibold text-[#172044]">Solution</Link>
        </div>
      ) : null}
      {notice || inCart ? (
        <Link href="/cart" className="mt-2 text-center text-xs font-semibold text-[#9a7428]">
          View cart
        </Link>
      ) : null}
    </article>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9Z" />
    </svg>
  );
}
