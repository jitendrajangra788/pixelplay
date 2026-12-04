"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { Cover } from "@/components/site/cover";
import { Stars } from "@/components/site/stars";
import { useShop } from "@/components/site/shop-provider";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { FREE_SHIPPING_CENTS } from "@/lib/shipping";
import { formatMoney } from "@/lib/utils";

export function SavedList({ mode }: { mode: "cart" | "wishlist" }) {
  const shop = useShop();
  const entries = mode === "cart" ? shop.cart : shop.wishlist;
  const savedKey = entries.map((item) => catalogKey(item)).join(",");
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);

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
    return <p className="text-sm text-neutral-500">Loading your {mode}…</p>;
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10">
        <p className="text-sm text-neutral-500">Nothing is saved here yet.</p>
        <Link href="/puzzles" className={`${storeButtonClass} mt-4`}>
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
  const itemCount = mode === "cart" ? shop.cart.reduce((sum, line) => sum + line.qty, 0) : items.length;

  return (
    <div>
      {mode === "cart" ? <CheckoutSteps current="cart" /> : null}
      <ul className={`${mode === "cart" ? "mt-6" : ""} space-y-3`}>
        {items.map((item) => {
          const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={catalogKey(item)} className="flex gap-3 rounded-2xl border border-neutral-200 bg-white p-2.5 shadow-[0_12px_30px_-28px_rgba(0,0,0,0.45)] sm:gap-4 sm:p-3">
              <Link href={item.href} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-24">
                <Cover src={item.image} alt="" sizes="96px" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={item.href} className="line-clamp-2 font-semibold text-black hover:opacity-70">
                  {item.title}
                </Link>
                <p className="mt-1 text-sm text-neutral-500">{item.category}</p>
                {item.kind === "puzzle" ? (
                  <div className="mt-2">
                    <Stars value={item.rating} count={item.reviewCount} />
                  </div>
                ) : null}
                {item.priceCents ? (
                  <p className="mt-2 text-sm font-semibold text-black">
                    {formatMoney(item.priceCents)}
                    {mode === "cart" && qty > 1 ? ` · ${formatMoney(item.priceCents * qty)}` : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-neutral-500">No store price</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {mode === "cart" ? (
                    <div className="inline-flex items-center overflow-hidden rounded-full border border-neutral-300">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        className="grid h-9 w-9 place-items-center text-neutral-700 hover:bg-neutral-100"
                        onClick={() => shop.setQty(item, Math.max(0, qty - 1))}
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold">{qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        className="grid h-9 w-9 place-items-center text-neutral-700 hover:bg-neutral-100"
                        onClick={() => shop.setQty(item, Math.min(20, qty + 1))}
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button type="button" className={storeButtonClass} onClick={() => shop.addCart(item)}>
                      Add to Cart
                    </button>
                  )}
                  <button type="button" className={storeGhostClass} onClick={() => shop.remove(mode, item)}>
                    Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {mode === "cart" ? (
        <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-neutral-500">{itemCount} item{itemCount === 1 ? "" : "s"} · Subtotal</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-black">{formatMoney(subtotal)}</p>
              <p className="mt-1 text-sm text-neutral-500">
                {subtotal >= FREE_SHIPPING_CENTS
                  ? "Shipping is free on this order."
                  : `Add ${formatMoney(FREE_SHIPPING_CENTS - subtotal)} more for free shipping.`}
              </p>
            </div>
          </div>

          {orderLines ? (
            <div className="mt-5 space-y-3 border-t border-neutral-200 pt-5">
              <label className="flex items-start gap-3 text-sm text-neutral-700">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-neutral-300"
                />
                <span>
                  I confirm this cart is correct and want to continue to delivery details and secure payment.
                </span>
              </label>
              {confirmed ? (
                <Link href="/checkout" className={`${storeButtonClass} w-full sm:w-auto`}>
                  Confirm & continue to checkout
                </Link>
              ) : (
                <button type="button" disabled className={`${storeButtonClass} w-full opacity-50 sm:w-auto`}>
                  Confirm cart to continue
                </button>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">Add a priced puzzle before placing an order.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
