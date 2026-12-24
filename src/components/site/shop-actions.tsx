"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CatalogKind } from "@/lib/catalog";
import { PriceInline } from "@/components/site/price";
import { useShop } from "@/components/site/shop-provider";
import { discountPercent } from "@/lib/utils";

const STICKY_BAR_HEIGHT = "4.25rem";

export function ShopActions({
  id,
  kind,
  title,
  priced = true,
  inStock = true,
  stockNote,
  priceCents = 0,
  compareAtCents = 0,
}: {
  id: string;
  kind: CatalogKind;
  title: string;
  priced?: boolean;
  inStock?: boolean;
  stockNote?: string;
  priceCents?: number;
  compareAtCents?: number | null;
}) {
  const shop = useShop();
  const router = useRouter();
  const ref = { id, kind };
  const saved = shop.has("wishlist", ref);
  const inCart = shop.has("cart", ref);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  const canBuy = priced && inStock;
  const off = discountPercent(priceCents, compareAtCents ?? 0);

  useEffect(() => {
    const target = buttonsRef.current;
    if (!canBuy || !target) return;
    const phone = window.matchMedia("(max-width: 1023px)");
    let passed = false;
    const update = () => setShowBar(phone.matches && passed);
    const observer = new IntersectionObserver(([entry]) => {
      passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      update();
    });
    observer.observe(target);
    phone.addEventListener("change", update);
    return () => {
      observer.disconnect();
      phone.removeEventListener("change", update);
    };
  }, [canBuy]);

  useEffect(() => {
    if (!showBar) return;
    const root = document.documentElement;
    root.style.setProperty("--sticky-bar-h", STICKY_BAR_HEIGHT);
    document.body.style.paddingBottom = STICKY_BAR_HEIGHT;
    return () => {
      root.style.removeProperty("--sticky-bar-h");
      document.body.style.paddingBottom = "";
    };
  }, [showBar]);

  function bump(delta: number) {
    setQty((current) => Math.min(20, Math.max(1, current + delta)));
  }

  function addToCart() {
    shop.addCart(ref, qty);
    if (shop.loggedIn) setAdded(true);
  }

  function buyNow() {
    shop.addCart(ref, qty);
    if (shop.loggedIn) router.push("/checkout");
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

      {canBuy ? (
        <div ref={buttonsRef} className="grid gap-2.5 sm:grid-cols-2">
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

      {canBuy ? (
        <div
          aria-hidden={!showBar}
          inert={!showBar}
          className={`fixed inset-x-0 bottom-0 z-50 border-t border-[#D4AF37]/25 bg-[#0d0c0a]/95 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-18px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md transition-transform duration-300 print:hidden lg:hidden ${
            showBar ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-[#9a9080]">{title}</p>
              <div className="flex items-baseline gap-1.5 text-[#f3eee4]">
                <PriceInline cents={priceCents * qty} className="text-base" />
                {off > 0 ? <span className="text-xs font-semibold text-[#e8a54b]">-{off}%</span> : null}
                {qty > 1 ? <span className="text-[11px] text-[#8a8276]">× {qty}</span> : null}
              </div>
            </div>
            <button
              type="button"
              onClick={addToCart}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/50 px-3.5 text-sm font-semibold text-[#e8d48a] transition hover:bg-[#D4AF37]/10"
            >
              {inCart || added ? "Added ✓" : "Add to cart"}
            </button>
            <button
              type="button"
              onClick={buyNow}
              className="store-gold-cta inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#f0d56a] to-[#c9a227] px-4 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
            >
              Buy now
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
