"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { Cover } from "@/components/site/cover";
import { Stars } from "@/components/site/stars";
import { useShop } from "@/components/site/shop-provider";
import { storeButtonClass } from "@/lib/styles";
import { FREE_SHIPPING_CENTS } from "@/lib/shipping";
import { formatMoney } from "@/lib/utils";

export function SavedList({ mode }: { mode: "cart" | "wishlist" }) {
  const shop = useShop();
  const entries = mode === "cart" ? shop.cart : shop.wishlist;
  const savedKey = entries.map((item) => catalogKey(item)).join(",");
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shop.ready) return;
    if (!savedKey) {
      setItems([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetch(`/api/catalog?items=${encodeURIComponent(savedKey)}`)
      .then((response) => {
        if (!response.ok) throw new Error("catalog");
        return response.json();
      })
      .then((data: CatalogCard[]) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shop.ready, savedKey]);

  if (!shop.ready || loading) {
    return <p className="text-sm text-[#5d6b88]">Loading your {mode}…</p>;
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#e1e4ef] bg-white px-5 py-10">
        <p className="text-sm text-[#5d6b88]">Nothing is saved here yet.</p>
        <Link href="/puzzles" className="mt-4 inline-flex rounded-full bg-[#c6a15b] px-4 py-2.5 text-sm font-semibold text-white">
          Browse puzzles
        </Link>
      </div>
    );
  }

  const subtotal = items.reduce((sum, item) => {
    const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
    return sum + (item.priceCents ?? 0) * (mode === "cart" ? qty : 1);
  }, 0);
  const orderLines = items
    .filter((item) => item.kind === "puzzle" && item.priceCents)
    .map((item) => {
      const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
      return `${item.id}:${qty}`;
    })
    .join(",");

  return (
    <div>
      <ul className="space-y-3">
        {items.map((item) => {
          const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={catalogKey(item)} className="flex gap-4 rounded-2xl border border-[#e7e9f2] bg-white p-3">
              <Link href={item.href} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f4f5fa]">
                <Cover src={item.image} alt="" sizes="96px" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={item.href} className="line-clamp-2 font-semibold text-[#172044] hover:text-[#9a7428]">
                  {item.title}
                </Link>
                <p className="mt-1 text-sm text-[#6b7694]">{item.category}</p>
                {item.blurb ? <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#5d6b88]">{item.blurb}</p> : null}
                {item.kind === "puzzle" ? <div className="mt-2"><Stars value={item.rating} count={item.reviewCount} /></div> : null}
                {item.priceCents ? (
                  <p className="mt-2 text-sm font-semibold text-[#172044]">
                    {formatMoney(item.priceCents)}
                    {mode === "cart" && qty > 1 ? ` · ${formatMoney(item.priceCents * qty)}` : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-[#6b7694]">No store price</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {mode === "cart" ? (
                    <label className="flex items-center gap-2 text-xs font-medium text-[#172044]">
                      Qty
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={qty}
                        onChange={(event) => shop.setQty(item, Math.min(20, Math.max(0, Number(event.target.value) || 0)))}
                        className="w-16 rounded-full border border-[#e4e7f2] px-3 py-1.5 text-sm outline-none focus:border-[#9a7428]"
                      />
                    </label>
                  ) : (
                    <button type="button" className="rounded-full bg-[#c6a15b] px-3 py-1.5 text-xs font-semibold text-white" onClick={() => shop.addCart(item)}>
                      Add to Cart
                    </button>
                  )}
                  <button type="button" className="rounded-full border border-[#e4e7f2] px-3 py-1.5 text-xs font-semibold text-[#172044]" onClick={() => shop.remove(mode, item)}>
                    Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {mode === "cart" ? (
        <div className="mt-6 rounded-2xl border border-[#e7e9f2] bg-white p-4">
          <p className="text-sm text-[#5d6b88]">Subtotal</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#172044]">{formatMoney(subtotal)}</p>
          <p className="mt-1 text-sm text-[#5d6b88]">{subtotal >= FREE_SHIPPING_CENTS ? "Shipping is free on this order." : `Add ${formatMoney(FREE_SHIPPING_CENTS - subtotal)} more for free shipping.`}</p>
          {orderLines ? (
            <Link href="/checkout" className={`${storeButtonClass} mt-4`}>Checkout</Link>
          ) : (
            <p className="mt-4 text-sm text-[#5d6b88]">Add a priced puzzle before placing an order.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
