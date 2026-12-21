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
    router.push("/checkout");
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-[#9a9080]">Qty</span>
        <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#d4af37]/25 bg-[#12100c]">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => bump(-1)}
            className="grid h-11 w-11 place-items-center text-lg text-[#d7cfc2] transition hover:bg-white/10"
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
            className="h-11 w-12 border-x border-[#d4af37]/25 bg-[#12100c] text-center text-sm font-semibold text-[#f3eee4] outline-none"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => bump(1)}
            className="grid h-11 w-11 place-items-center text-lg text-[#d7cfc2] transition hover:bg-white/10"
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
            className="store-gold-cta inline-flex h-12 items-center justify-center rounded-xl bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
          >
            {inCart || added ? "Added · Add more" : "Add to cart"}
          </button>
          <button
            type="button"
            onClick={buyNow}
            className="store-gold-cta inline-flex h-12 items-center justify-center rounded-xl border border-[#c9a227]/70 bg-gradient-to-b from-[#f0d56a] to-[#c9a227] px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
          >
            Buy now
          </button>
        </div>
      ) : priced ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300">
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
            className="text-sm font-semibold text-[#e8d48a] underline decoration-[#d4af37]/30 underline-offset-4 hover:decoration-[#c9a227]"
          >
            Review cart →
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => shop.toggleWish(ref)}
          aria-pressed={saved}
          className="inline-flex min-h-10 items-center text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]"
        >
          {saved ? "♥ Saved to wishlist" : "♡ Save to wishlist"}
        </button>
      </div>

      <ul className="grid gap-2.5 rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4 text-sm text-[#d7cfc2] sm:grid-cols-2">
        {[
          { label: "Secure checkout", href: null },
          { label: "Exchange only · no returns", href: "/shipping" },
        ].map((item) => (
          <li key={item.label} className="inline-flex items-center gap-2">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#c9a227]/20 text-[10px] font-bold text-[#8f7320]">
              ✓
            </span>
            {item.href ? (
              <Link href={item.href} className="transition hover:text-[#e8d48a]">
                {item.label}
              </Link>
            ) : (
              item.label
            )}
          </li>
        ))}
      </ul>
      <span className="sr-only">{title}</span>
    </div>
  );
}
