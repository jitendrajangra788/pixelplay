"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogKind } from "@/lib/catalog";
import { useShop } from "@/components/site/shop-provider";

export function ShopActions({ id, kind, title }: { id: string; kind: CatalogKind; title: string }) {
  const shop = useShop();
  const ref = { id, kind };
  const saved = shop.has("wishlist", ref);
  const inCart = shop.has("cart", ref);
  const [qty, setQty] = useState(1);

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm font-medium text-[#172044]">
        Qty
        <input
          type="number"
          min={1}
          max={20}
          value={qty}
          onChange={(event) => setQty(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
          className="w-16 rounded-full border border-[#e4e7f2] px-3 py-2 text-sm outline-none focus:border-[#5125D5]"
        />
      </label>
      <button type="button" onClick={() => shop.addCart(ref, qty)} className="rounded-full bg-[#5125D5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3f1cb0]">
        {inCart ? "Add more" : "Add to Cart"}
      </button>
      {inCart ? (
        <Link href="/cart" className="rounded-full border border-[#e4e7f2] bg-white px-5 py-2.5 text-sm font-semibold text-[#172044]">
          View cart
        </Link>
      ) : null}
      <button type="button" onClick={() => shop.toggleWish(ref)} aria-pressed={saved} className="rounded-full border border-[#e4e7f2] bg-white px-5 py-2.5 text-sm font-semibold text-[#172044]">
        {saved ? `Saved ${title}` : "Add to wishlist"}
      </button>
    </div>
  );
}
