"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { formatMoney } from "@/lib/utils";

export function ProductCard({ item }: { item: CatalogCard }) {
  const shop = useShop();
  const ref = { kind: item.kind, id: item.id };
  const inCart = shop.has("cart", ref);
  const [notice, setNotice] = useState(false);

  return (
    <article className="flex h-full flex-col">
      <Link href={item.href} className="relative block aspect-square overflow-hidden rounded-2xl bg-neutral-100">
        <Cover
          src={item.image}
          alt={item.title}
          quality={75}
          sizes="(min-width: 1280px) 320px, (min-width: 768px) 30vw, 45vw"
        />
      </Link>
      <p className="mt-3 text-xs text-neutral-500">{item.category}</p>
      <Link href={item.href} className="mt-1 line-clamp-2 text-base font-semibold text-black hover:opacity-70">
        {item.title}
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {item.priceCents ? <p className="text-sm font-medium text-black">{formatMoney(item.priceCents)}</p> : <span />}
        <button
          type="button"
          onClick={() => {
            shop.addCart(ref);
            setNotice(true);
          }}
          className="rounded-full bg-black px-3.5 py-2 text-xs font-medium text-[#fff] transition hover:bg-neutral-800 sm:px-4 sm:text-sm"
        >
          {inCart ? "In cart" : "Add to Cart"}
        </button>
      </div>
      {notice || inCart ? (
        <Link href="/cart" className="mt-2 text-xs font-medium text-neutral-500 hover:text-black">
          View cart →
        </Link>
      ) : null}
    </article>
  );
}
