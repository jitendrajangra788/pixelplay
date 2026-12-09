"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { startCheckout } from "@/lib/actions/checkout";
import type { CartLine, CatalogCard } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { CheckoutSteps } from "@/components/site/checkout-steps";
import { Cover } from "@/components/site/cover";
import { useShop } from "@/components/site/shop-provider";
import { COUNTRIES, shippingFor } from "@/lib/shipping";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export function CheckoutForm({
  defaults,
  rates,
  taxNote,
}: {
  defaults: { email: string; name: string; phone?: string; address?: string } | null;
  rates: { freeShippingCents: number; flatShippingCents: number };
  taxNote?: string;
}) {
  const shop = useShop();
  const savedKey = shop.cart.map((item) => catalogKey(item)).join(",");
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [discountCents, setDiscountCents] = useState(0);
  const [shippingOverride, setShippingOverride] = useState<number | null>(null);
  const [email, setEmail] = useState(defaults?.email ?? "");
  const [state, action] = useActionState(startCheckout, initialState);

  useEffect(() => {
    if (!shop.ready) return;
    if (!savedKey) {
      setItems([]);
      setLoading(false);
      return;
    }
    let active = true;
    fetch(`/api/catalog?items=${encodeURIComponent(savedKey)}`)
      .then((response) => response.json())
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

  const priced = items.filter((item) => item.kind === "puzzle" && item.priceCents);
  const subtotal = priced.reduce((sum, item) => {
    const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
    return sum + (item.priceCents ?? 0) * qty;
  }, 0);
  const baseShipping = priced.length ? shippingFor(subtotal, rates) : 0;
  const shipping = shippingOverride ?? baseShipping;
  const lines = priced
    .map((item) => {
      const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
      return `${item.id}:${qty}`;
    })
    .join(",");

  async function applyPromo() {
    if (!promoInput.trim() || !subtotal) return;
    setPromoMessage("Checking…");
    try {
      const params = new URLSearchParams({
        code: promoInput.trim(),
        subtotal: String(subtotal),
        email,
      });
      const response = await fetch(`/api/promo?${params}`);
      const data = await response.json();
      if (!data.ok) {
        setPromoApplied("");
        setDiscountCents(0);
        setShippingOverride(null);
        setPromoMessage(data.message || "Invalid promo.");
        return;
      }
      setPromoApplied(data.code);
      setDiscountCents(data.discountCents);
      setShippingOverride(data.shippingCents);
      setPromoMessage(data.message);
    } catch {
      setPromoMessage("Could not check that promo right now.");
    }
  }

  function clearPromo() {
    setPromoInput("");
    setPromoApplied("");
    setDiscountCents(0);
    setShippingOverride(null);
    setPromoMessage("");
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <CheckoutSteps current="details" />
        <h1 className="mt-5 text-[1.85rem] font-semibold tracking-tight text-black sm:mt-6 sm:text-4xl">Delivery details</h1>
        <p className="mt-2 text-sm text-neutral-500">Where should we ship this order? Payment gateway is next.</p>
        {state.message ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.message}</p> : null}
        <form action={action} className="mt-6 grid gap-4 rounded-[1.35rem] border border-neutral-200 bg-white p-4 sm:rounded-3xl sm:p-6">
          <input type="hidden" name="lines" value={lines} />
          <input type="hidden" name="promoCode" value={promoApplied} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Email"
              name="email"
              type="email"
              defaultValue={defaults?.email}
              error={state.fieldErrors?.email}
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
            />
            <Field label="Full name" name="shippingName" defaultValue={defaults?.name} error={state.fieldErrors?.shippingName} autoComplete="name" />
            <Field label="Phone" name="phone" defaultValue={defaults?.phone} autoComplete="tel" error={state.fieldErrors?.phone} />
            <label className="grid gap-1 text-sm font-medium text-black">
              Country
              <select name="country" defaultValue="IN" className={storeFieldClass}>
                {COUNTRIES.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <Field label="Address" name="address1" defaultValue={defaults?.address} autoComplete="address-line1" error={state.fieldErrors?.address1} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Apartment, suite (optional)" name="address2" autoComplete="address-line2" error={state.fieldErrors?.address2} />
            </div>
            <Field label="City" name="city" autoComplete="address-level2" error={state.fieldErrors?.city} />
            <Field label="State or region" name="region" autoComplete="address-level1" error={state.fieldErrors?.region} />
            <Field label="Postal code" name="postalCode" autoComplete="postal-code" error={state.fieldErrors?.postalCode} />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <p className="text-sm font-semibold text-black">Promo code</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                value={promoInput}
                onChange={(event) => setPromoInput(event.target.value.toUpperCase())}
                placeholder="WELCOME10"
                className={storeFieldClass}
                aria-label="Promo code"
              />
              <button type="button" onClick={applyPromo} className={`${storeButtonClass} sm:w-auto`}>
                Apply
              </button>
              {promoApplied ? (
                <button type="button" onClick={clearPromo} className="text-sm font-medium text-neutral-500 hover:text-black">
                  Clear
                </button>
              ) : null}
            </div>
            {promoMessage ? (
              <p className={`mt-2 text-sm ${promoApplied ? "text-emerald-700" : "text-rose-600"}`}>{promoMessage}</p>
            ) : null}
            {state.fieldErrors?.promoCode ? <p className="mt-2 text-sm text-rose-600">{state.fieldErrors.promoCode}</p> : null}
          </div>

          {taxNote ? <p className="text-xs text-neutral-500">{taxNote}</p> : null}
          <button className={storeButtonClass} disabled={!lines || loading}>Continue to payment gateway</button>
          <Link href="/cart" className="text-center text-sm font-medium text-neutral-500 hover:text-black">← Back to cart</Link>
        </form>
      </div>
      <OrderSummary
        items={priced}
        cart={shop.cart}
        subtotal={subtotal}
        shipping={shipping}
        discountCents={discountCents}
        promoCode={promoApplied}
        loading={!shop.ready || loading}
        freeShippingAt={rates.freeShippingCents}
      />
    </div>
  );
}

function Field({
  label,
  name,
  error,
  ...props
}: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1 text-sm font-medium text-black">
      {label}
      <input name={name} required={name !== "address2"} className={storeFieldClass} {...props} />
      {error ? <span className="text-rose-600">{error}</span> : null}
    </label>
  );
}

export function OrderSummary({
  items,
  cart,
  subtotal,
  shipping,
  discountCents = 0,
  promoCode = "",
  loading,
  freeShippingAt,
}: {
  items: CatalogCard[];
  cart: CartLine[];
  subtotal: number;
  shipping: number;
  discountCents?: number;
  promoCode?: string;
  loading: boolean;
  freeShippingAt?: number;
}) {
  const total = Math.max(0, subtotal - discountCents) + shipping;
  return (
    <aside className="h-fit rounded-3xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-24">
      <h2 className="text-2xl font-semibold tracking-tight text-black">Order summary</h2>
      {freeShippingAt && shipping > 0 ? (
        <p className="mt-2 text-xs text-neutral-500">Free shipping from {formatMoney(freeShippingAt)}.</p>
      ) : null}
      {loading ? <p className="mt-4 text-sm text-neutral-500">Loading your cart…</p> : null}
      {!loading && !items.length ? (
        <p className="mt-4 text-sm text-neutral-500">
          Your cart has no priced puzzles. <Link href="/puzzles" className="font-semibold text-black underline">Browse puzzles</Link>
        </p>
      ) : null}
      <ul className="mt-4 space-y-3">
        {items.map((item) => {
          const qty = cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={item.id} className="flex gap-3">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                <Cover src={item.image} alt="" sizes="64px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-black">{item.title}</span>
                <span className="block text-xs text-neutral-500">Qty {qty}</span>
              </span>
              <span className="text-sm font-semibold text-black">{formatMoney((item.priceCents ?? 0) * qty)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-neutral-200 pt-4 text-sm">
        <div className="flex justify-between text-neutral-500"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
        {discountCents > 0 ? (
          <div className="flex justify-between text-emerald-700">
            <dt>Discount{promoCode ? ` (${promoCode})` : ""}</dt>
            <dd>−{formatMoney(discountCents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between text-neutral-500"><dt>Shipping</dt><dd>{shipping ? formatMoney(shipping) : "Free"}</dd></div>
        <div className="flex justify-between text-base font-semibold text-black"><dt>Total</dt><dd>{formatMoney(total)}</dd></div>
      </dl>
    </aside>
  );
}
