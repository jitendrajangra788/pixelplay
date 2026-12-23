"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CatalogCard } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { Cover } from "@/components/site/cover";
import { Stars } from "@/components/site/stars";
import { useShop } from "@/components/site/shop-provider";
import { freeShippingNote, shipsFreeAlways, type ShippingRates } from "@/lib/shipping";
import { storeButtonClass, storeGhostClass } from "@/lib/styles";
import { cn, formatMoney } from "@/lib/utils";

export function SavedList({ mode }: { mode: "cart" | "wishlist" }) {
  const shop = useShop();
  const entries = mode === "cart" ? shop.cart : shop.wishlist;
  const savedKey = entries.map((item) => catalogKey(item)).join(",");
  const qtyKey = mode === "cart" ? shop.cart.map((line) => `${catalogKey(line)}:${line.qty}`).join(",") : savedKey;
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [bundleCfg, setBundleCfg] = useState<{ bundleMinQty: number; bundleDiscountPercent: number } | null>(null);
  const [rates, setRates] = useState<ShippingRates | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const shareMerged = useRef(false);

  // Opening a shared wishlist link (?share=puzzle:id,...) merges those items in.
  useEffect(() => {
    if (mode !== "wishlist" || !shop.ready || shareMerged.current) return;
    shareMerged.current = true;
    const raw = new URLSearchParams(window.location.search).get("share") ?? "";
    const kinds = new Set(["puzzle", "photo", "video"]);
    for (const part of raw.split(",").slice(0, 40)) {
      const [kind, id] = part.split(":");
      if (kind && id && kinds.has(kind)) shop.addWish({ kind: kind as "puzzle" | "photo" | "video", id });
    }
    if (raw) window.history.replaceState(null, "", window.location.pathname);
  }, [mode, shop]);

  useEffect(() => {
    if (mode !== "cart") return;
    let active = true;
    fetch("/api/store-config")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setBundleCfg({ bundleMinQty: data.bundleMinQty ?? 0, bundleDiscountPercent: data.bundleDiscountPercent ?? 0 });
        if (typeof data.freeShippingCents === "number" && typeof data.flatShippingCents === "number") {
          setRates({ freeShippingCents: data.freeShippingCents, flatShippingCents: data.flatShippingCents });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [mode]);

  useEffect(() => {
    setConfirmed(false);
  }, [qtyKey]);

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
    return <p className="text-sm text-[#9a9080]">Loading your {mode}…</p>;
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-10">
        <p className="text-sm text-[#9a9080]">
          {mode === "cart"
            ? "Your cart is empty. Add a puzzle from the shop to continue checkout."
            : "Nothing saved here yet. Browse the catalog and tap the heart on any puzzle."}
        </p>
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
  const bundleEnabled = Boolean(bundleCfg && bundleCfg.bundleMinQty > 0 && bundleCfg.bundleDiscountPercent > 0);
  const pricedQty = items
    .filter((item) => item.kind === "puzzle" && item.priceCents)
    .reduce((sum, item) => sum + (shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1), 0);
  const bundleApplies = Boolean(bundleEnabled && bundleCfg && pricedQty >= bundleCfg.bundleMinQty);
  const bundleDiscountCents = bundleApplies && bundleCfg ? Math.round((subtotal * bundleCfg.bundleDiscountPercent) / 100) : 0;

  return (
    <div>
      {mode === "cart" ? <CheckoutSteps current="cart" /> : null}
      {mode === "wishlist" && items.length ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#d4af37]/20 bg-[#14110e] px-4 py-3">
          <p className="min-w-0 flex-1 text-sm text-[#9a9080]">
            Send this wishlist to family or friends — they can save everything with one link.
          </p>
          <button
            type="button"
            className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-[#d4af37]/35 px-4 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#d4af37]/10"
            onClick={async () => {
              const share = items.map((item) => catalogKey(item)).join(",");
              const url = `${window.location.origin}/wishlist?share=${encodeURIComponent(share)}`;
              try {
                await navigator.clipboard.writeText(url);
                setShareCopied(true);
                setTimeout(() => setShareCopied(false), 2500);
              } catch {
                window.prompt("Copy your wishlist link:", url);
              }
            }}
          >
            {shareCopied ? "Link copied ✓" : "Copy share link"}
          </button>
        </div>
      ) : null}
      <ul className={`${mode === "cart" ? "mt-6" : ""} space-y-3`}>
        {items.map((item) => {
          const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={catalogKey(item)} className="flex gap-3 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-2.5 shadow-[0_12px_30px_-28px_rgba(201,162,39,0.1)] sm:gap-4 sm:p-3">
              <Link href={item.href} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#1a1612] sm:h-24 sm:w-24">
                <Cover src={item.image} alt="" sizes="96px" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={item.href} className="line-clamp-2 font-semibold text-[#f3eee4] hover:text-[#e8d48a]">
                  {item.title}
                </Link>
                <p className="mt-1 text-sm text-[#9a9080]">{item.category}</p>
                {item.kind === "puzzle" && item.reviewCount > 0 ? (
                  <div className="mt-2">
                    <Stars value={item.rating} count={item.reviewCount} />
                  </div>
                ) : null}
                {item.priceCents ? (
                  <p className="mt-2 text-sm font-semibold text-[#f3eee4]">
                    {formatMoney(item.priceCents)}
                    {mode === "cart" && qty > 1 ? ` · ${formatMoney(item.priceCents * qty)}` : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-[#8a8276]">No store price</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {mode === "cart" ? (
                    <div className="inline-flex items-center overflow-hidden rounded-full border border-[#d4af37]/25">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        className="grid h-9 w-9 place-items-center text-[#d7cfc2] hover:bg-white/10"
                        onClick={() => shop.setQty(item, Math.max(0, qty - 1))}
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold text-[#f3eee4]">{qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        className="grid h-9 w-9 place-items-center text-[#d7cfc2] hover:bg-white/10"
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
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-gradient-to-b from-[#18140f] to-[#12100c]">
          <div className="px-5 py-4 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a9080]">
              {itemCount} item{itemCount === 1 ? "" : "s"} · Total
            </p>
            <p className="mt-1.5 font-[family-name:var(--font-syne)] text-3xl font-bold tracking-tight text-[#f3eee4] sm:text-4xl">
              {formatMoney(subtotal)}
            </p>
            {bundleEnabled && bundleCfg ? (
              bundleApplies ? (
                <p className="mt-2 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Bundle discount −{formatMoney(bundleDiscountCents)} ({bundleCfg.bundleDiscountPercent}% off {bundleCfg.bundleMinQty}+ items) applies at checkout
                </p>
              ) : (
                <p className="mt-2 text-xs font-medium text-[#c9a227]">
                  Add {bundleCfg.bundleMinQty - pricedQty} more item{bundleCfg.bundleMinQty - pricedQty === 1 ? "" : "s"} to unlock {bundleCfg.bundleDiscountPercent}% bundle discount
                </p>
              )
            ) : null}
            {rates && orderLines ? (
              <p className="mt-2 text-xs text-[#9a9080]">
                {shipsFreeAlways(rates)
                  ? freeShippingNote(rates)
                  : subtotal >= rates.freeShippingCents
                    ? "Free shipping unlocked"
                    : `Add ${formatMoney(rates.freeShippingCents - subtotal)} more for free shipping`}
              </p>
            ) : null}
          </div>

          {orderLines ? (
            <div className="space-y-3 border-t border-[#d4af37]/15 bg-[#0e0c0a]/60 px-5 py-5 sm:px-6">
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition",
                  confirmed
                    ? "border-[#c9a227]/45 bg-[#c9a227]/10 text-[#f3eee4]"
                    : "border-[#d4af37]/20 bg-[#14110e] text-[#d7cfc2] hover:border-[#d4af37]/40",
                )}
              >
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#d4af37]/40 bg-[#14110e] accent-[#c9a227]"
                />
                <span className="leading-5">
                  Cart looks right — continue to delivery details and secure payment.
                </span>
              </label>

              {confirmed ? (
                <Link
                  href="/checkout"
                  className="store-gold-cta inline-flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-6 text-sm font-semibold text-[#1a1408] shadow-[0_12px_28px_-16px_rgba(201,162,39,0.85)] transition hover:brightness-110"
                >
                  Continue to checkout →
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full border border-[#d4af37]/20 bg-[#1a1612] px-6 text-sm font-semibold text-[#8a8276]"
                >
                  Tick the box to continue
                </button>
              )}
              <p className="text-center text-[11px] leading-4 text-[#8a8276]">
                Guests can checkout · Online pay only · Exchange only (no returns / cash)
              </p>
            </div>
          ) : (
            <p className="border-t border-[#d4af37]/15 px-5 py-4 text-sm text-[#9a9080] sm:px-6">
              Add a priced puzzle before placing an order.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
