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

export function CheckoutForm({ defaults }: { defaults: { email: string; name: string } | null }) {
  const shop = useShop();
  const savedKey = shop.cart.map((item) => catalogKey(item)).join(",");
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [loading, setLoading] = useState(true);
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
  const shipping = priced.length ? shippingFor(subtotal) : 0;
  const lines = priced
    .map((item) => {
      const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
      return `${item.id}:${qty}`;
    })
    .join(",");

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <CheckoutSteps current="details" />
        <h1 className="mt-6 font-display text-4xl font-semibold text-[#172044]">Checkout</h1>
        <p className="mt-2 text-sm text-[#5d6b88]">Delivery details, then a secure card payment.</p>
        {state.message ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.message}</p> : null}
        <form action={action} className="mt-6 grid gap-4 rounded-3xl border border-[#e7e9f2] bg-white p-5 sm:p-6">
          <input type="hidden" name="lines" value={lines} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" name="email" type="email" defaultValue={defaults?.email} error={state.fieldErrors?.email} autoComplete="email" />
            <Field label="Full name" name="shippingName" defaultValue={defaults?.name} error={state.fieldErrors?.shippingName} autoComplete="name" />
            <Field label="Phone" name="phone" autoComplete="tel" error={state.fieldErrors?.phone} />
            <label className="grid gap-1 text-sm font-medium text-[#172044]">
              Country
              <select name="country" defaultValue="IN" className={storeFieldClass}>
                {COUNTRIES.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <Field label="Address" name="address1" autoComplete="address-line1" error={state.fieldErrors?.address1} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Apartment, suite (optional)" name="address2" autoComplete="address-line2" error={state.fieldErrors?.address2} />
            </div>
            <Field label="City" name="city" autoComplete="address-level2" error={state.fieldErrors?.city} />
            <Field label="State or region" name="region" autoComplete="address-level1" error={state.fieldErrors?.region} />
            <Field label="Postal code" name="postalCode" autoComplete="postal-code" error={state.fieldErrors?.postalCode} />
          </div>
          <button className={storeButtonClass} disabled={!lines || loading}>Continue to payment</button>
        </form>
      </div>
      <OrderSummary items={priced} cart={shop.cart} subtotal={subtotal} shipping={shipping} loading={!shop.ready || loading} />
    </div>
  );
}

function Field({ label, name, error, ...props }: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1 text-sm font-medium text-[#172044]">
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
  loading,
}: {
  items: CatalogCard[];
  cart: CartLine[];
  subtotal: number;
  shipping: number;
  loading: boolean;
}) {
  return (
    <aside className="h-fit rounded-3xl border border-[#e7e9f2] bg-white p-5 lg:sticky lg:top-24">
      <h2 className="font-display text-2xl font-semibold text-[#172044]">Order summary</h2>
      {loading ? <p className="mt-4 text-sm text-[#5d6b88]">Loading your cart…</p> : null}
      {!loading && !items.length ? (
        <p className="mt-4 text-sm text-[#5d6b88]">
          Your cart has no priced puzzles. <Link href="/puzzles" className="font-semibold text-[#9a7428]">Browse puzzles</Link>
        </p>
      ) : null}
      <ul className="mt-4 space-y-3">
        {items.map((item) => {
          const qty = cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={item.id} className="flex gap-3">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#f4f5fa]">
                <Cover src={item.image} alt="" sizes="64px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#172044]">{item.title}</span>
                <span className="block text-xs text-[#6b7694]">Qty {qty}</span>
              </span>
              <span className="text-sm font-semibold text-[#172044]">{formatMoney((item.priceCents ?? 0) * qty)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-[#eef0f6] pt-4 text-sm">
        <div className="flex justify-between text-[#5d6b88]"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
        <div className="flex justify-between text-[#5d6b88]"><dt>Shipping</dt><dd>{shipping ? formatMoney(shipping) : "Free"}</dd></div>
        <div className="flex justify-between text-base font-semibold text-[#172044]"><dt>Total</dt><dd>{formatMoney(subtotal + shipping)}</dd></div>
      </dl>
    </aside>
  );
}
