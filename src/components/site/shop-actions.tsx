"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogKind } from "@/lib/catalog";
import { useShop } from "@/components/site/shop-provider";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";

export function ShopActions({
  id,
  kind,
  title,
  priced = true,
  inStock = true,
  stockNote,
}: {
  id: string;
  kind: CatalogKind;
  title: string;
  priced?: boolean;
  inStock?: boolean;
  stockNote?: string;
}) {
  const shop = useShop();
  const router = useRouter();
  const ref = { id, kind };
  const saved = shop.has("wishlist", ref);
  const inCart = shop.has("cart", ref);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function bump(delta: number) {
    setQty((current) => Math.min(20, Math.max(1, current + delta)));
  }

  function addToCart() {
    shop.addCart(ref, qty);
    setAdded(true);
  }

  function buyNow() {
    shop.addCart(ref, qty);
    router.push("/cart");
  }

  return (
    <div className="mt-8 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="inline-flex w-fit items-center overflow-hidden rounded-full border border-neutral-300 bg-white">
          <button type="button" aria-label="Decrease quantity" onClick={() => bump(-1)} className="grid h-11 w-11 place-items-center text-lg text-neutral-700 transition hover:bg-neutral-100">
            −
          </button>
          <input
            type="number"
            min={1}
            max={20}
            value={qty}
            aria-label="Quantity"
            onChange={(event) => setQty(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
            className="h-11 w-14 border-x border-neutral-300 bg-white text-center text-sm font-semibold text-black outline-none"
          />
          <button type="button" aria-label="Increase quantity" onClick={() => bump(1)} className="grid h-11 w-11 place-items-center text-lg text-neutral-700 transition hover:bg-neutral-100">
            +
          </button>
        </div>

        {priced && inStock ? (
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-3">
            <button type="button" onClick={addToCart} className={`${storeButtonClass} w-full sm:w-auto`}>
              {inCart || added ? "Added · Add more" : "Add to Cart"}
            </button>
            <button type="button" onClick={buyNow} className={`${storeGhostClass} w-full sm:w-auto`}>
              Buy now
            </button>
          </div>
        ) : priced ? (
          <p className="text-sm font-medium text-rose-700">{stockNote || "Currently out of stock"}</p>
        ) : (
          <p className="text-sm text-neutral-500">Price coming soon — save it for later.</p>
        )}
      </div>
      {priced && inStock && stockNote ? <p className="text-sm text-neutral-500">{stockNote}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        {(inCart || added) && priced ? (
          <Link href="/cart" className="text-sm font-semibold text-black underline decoration-neutral-300 underline-offset-4 hover:decoration-black">
            Review cart & confirm →
          </Link>
        ) : null}
        <button type="button" onClick={() => shop.toggleWish(ref)} aria-pressed={saved} className={storeGhostClass}>
          {saved ? "Saved to wishlist" : "Add to wishlist"}
        </button>
      </div>

      <ul className="grid gap-2 border-t border-neutral-200 pt-4 text-sm text-neutral-600 sm:grid-cols-3">
        {["Secure checkout", "Free ship over ₹4,200"].map((item) => (
          <li key={item} className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rotate-45 bg-black" aria-hidden="true" />
            {item}
          </li>
        ))}
        <li className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rotate-45 bg-black" aria-hidden="true" />
          <Link href="/shipping" className="transition hover:text-black">
            Easy returns
          </Link>
        </li>
      </ul>
      <span className="sr-only">{title}</span>
    </div>
  );
}
