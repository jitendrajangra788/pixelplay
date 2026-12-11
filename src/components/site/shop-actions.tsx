"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogKind } from "@/lib/catalog";
import { useShop } from "@/components/site/shop-provider";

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
    <div className="mt-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-neutral-600">Qty</span>
        <div className="inline-flex items-center overflow-hidden rounded-xl border border-neutral-300 bg-white">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => bump(-1)}
            className="grid h-11 w-11 place-items-center text-lg text-neutral-700 transition hover:bg-neutral-100"
          >
            −
          </button>
          <input
            type="number"
            min={1}
            max={20}
            value={qty}
            aria-label="Quantity"
            onChange={(event) => setQty(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
            className="h-11 w-12 border-x border-neutral-300 bg-white text-center text-sm font-semibold text-black outline-none"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => bump(1)}
            className="grid h-11 w-11 place-items-center text-lg text-neutral-700 transition hover:bg-neutral-100"
          >
            +
          </button>
        </div>
      </div>

      {priced && inStock ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={addToCart}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#14110e] px-5 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            {inCart || added ? "Added · Add more" : "Add to cart"}
          </button>
          <button
            type="button"
            onClick={buyNow}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-[#c9a227] bg-[linear-gradient(105deg,#f8efd2_0%,#e8d48a_45%,#c9a227_100%)] px-5 text-sm font-semibold text-[#14110e] transition hover:brightness-[0.98]"
          >
            Buy now
          </button>
        </div>
      ) : priced ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {stockNote || "Currently out of stock"}
        </p>
      ) : (
        <p className="text-sm text-neutral-500">Price coming soon — save it for later.</p>
      )}

      {priced && inStock && stockNote ? <p className="text-sm text-neutral-500">{stockNote}</p> : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {(inCart || added) && priced ? (
          <Link
            href="/cart"
            className="text-sm font-semibold text-[#14110e] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#c9a227]"
          >
            Review cart →
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => shop.toggleWish(ref)}
          aria-pressed={saved}
          className="text-sm font-medium text-neutral-600 transition hover:text-black"
        >
          {saved ? "♥ Saved to wishlist" : "♡ Save to wishlist"}
        </button>
      </div>

      <ul className="grid gap-2.5 rounded-2xl border border-neutral-200 bg-[#fafaf8] p-4 text-sm text-neutral-700 sm:grid-cols-3">
        {["Secure checkout", "Free ship over ₹4,200"].map((item) => (
          <li key={item} className="inline-flex items-center gap-2">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#c9a227]/20 text-[10px] font-bold text-[#8f7320]">
              ✓
            </span>
            {item}
          </li>
        ))}
        <li className="inline-flex items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#c9a227]/20 text-[10px] font-bold text-[#8f7320]">
            ✓
          </span>
          <Link href="/shipping" className="transition hover:text-black">
            Easy returns
          </Link>
        </li>
      </ul>
      <span className="sr-only">{title}</span>
    </div>
  );
}
