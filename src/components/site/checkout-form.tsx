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
import { COUNTRIES, INDIA_STATES, freeShippingNote, shippingFor } from "@/lib/shipping";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

export function CheckoutForm({
  defaults,
  rates,
  taxNote,
  bundle,
  savedAddress,
}: {
  defaults: { email: string; name: string; phone?: string; address?: string } | null;
  rates: { freeShippingCents: number; flatShippingCents: number };
  taxNote?: string;
  bundle?: { minQty: number; percent: number };
  savedAddress?: {
    name: string;
    phone: string;
    address1: string;
    address2: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  } | null;
}) {
  const shop = useShop();
  const savedKey = shop.cart.map((item) => catalogKey(item)).join(",");
  const [fetched, setFetched] = useState<{ key: string; items: CatalogCard[]; error: boolean } | null>(null);
  const liveKeys = new Set(shop.cart.map((item) => catalogKey(item)));
  const items = savedKey ? (fetched?.items ?? []).filter((item) => liveKeys.has(catalogKey(item))) : [];
  const loading = Boolean(savedKey) && !fetched;
  const catalogError = Boolean(savedKey) && Boolean(fetched?.error);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [discountCents, setDiscountCents] = useState(0);
  const [shippingOverride, setShippingOverride] = useState<number | null>(null);
  const [email, setEmail] = useState(defaults?.email ?? "");
  const [country, setCountry] = useState(savedAddress?.country || "IN");
  const [state, action] = useActionState(startCheckout, initialState);
  const [pinLookup, setPinLookup] = useState<{ status: "idle" | "loading" | "ok" | "error"; message: string; areas: string[] }>({
    status: "idle",
    message: "",
    areas: [],
  });

  useEffect(() => {
    if (!shop.ready || !savedKey) return;
    let active = true;
    fetch(`/api/catalog?items=${encodeURIComponent(savedKey)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog");
        return response.json() as Promise<CatalogCard[]>;
      })
      .then((data) => {
        if (active) setFetched({ key: savedKey, items: Array.isArray(data) ? data : [], error: false });
      })
      .catch(() => {
        if (active) setFetched({ key: savedKey, items: [], error: true });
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
  const totalQty = priced.reduce((sum, item) => {
    const qty = shop.cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
    return sum + qty;
  }, 0);
  const bundleApplies = Boolean(bundle && bundle.minQty > 0 && bundle.percent > 0 && totalQty >= bundle.minQty);
  const bundleDiscountCents = bundleApplies && bundle ? Math.round((subtotal * bundle.percent) / 100) : 0;
  const afterBundle = Math.max(0, subtotal - bundleDiscountCents);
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
        subtotal: String(afterBundle),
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

  async function lookupPin(input: HTMLInputElement) {
    const pin = input.value.replace(/\D/g, "").slice(0, 6);
    if (input.value !== pin) input.value = pin;
    if (country !== "IN" || pin.length !== 6) {
      setPinLookup({ status: "idle", message: "", areas: [] });
      return;
    }
    setPinLookup({ status: "loading", message: "Finding your city and state…", areas: [] });
    try {
      const response = await fetch(`/api/pincode?pin=${pin}`);
      const data = await response.json();
      if (input.value !== pin) return;
      if (!data.ok) {
        setPinLookup({ status: "error", message: data.message || "PIN code not found.", areas: [] });
        return;
      }
      const form = input.form;
      const city = form?.elements.namedItem("city") as HTMLInputElement | null;
      const region = form?.elements.namedItem("region") as HTMLSelectElement | null;
      if (city && data.city) city.value = data.city;
      if (region && data.state) region.value = data.state;
      setPinLookup({
        status: "ok",
        message: [data.city, data.state].filter(Boolean).join(", "),
        areas: Array.isArray(data.areas) ? data.areas : [],
      });
    } catch {
      setPinLookup({ status: "error", message: "Couldn't look up this PIN. Please fill city and state.", areas: [] });
    }
  }

  function pickArea(button: HTMLButtonElement, area: string) {
    const field = button.form?.elements.namedItem("address2") as HTMLInputElement | null;
    if (!field) return;
    field.value = field.value.trim() ? `${field.value.trim()}, ${area}` : area;
    field.focus();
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
        <h1 className="mt-5 font-[family-name:var(--font-syne)] text-[1.85rem] font-bold tracking-tight text-[#f3eee4] sm:mt-6 sm:text-4xl">
          Delivery details
        </h1>
        <span aria-hidden="true" className="mt-3 block h-0.5 w-12 rounded-full bg-gradient-to-r from-[#c9a227] to-transparent" />
        <p className="mt-3 text-sm text-[#9a9080]">
          Where should we ship this order? Online payment is next — cash / COD not available.
        </p>
        {state.message && !state.ok ? (
          <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
            {state.message}
          </p>
        ) : null}
        <form action={action} className="mt-6 grid gap-4 rounded-[1.35rem] border border-[#d4af37]/20 bg-[#12100c] p-4 sm:rounded-3xl sm:p-6">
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
            <Field label="Full name" name="shippingName" defaultValue={savedAddress?.name || defaults?.name} error={state.fieldErrors?.shippingName} autoComplete="name" />
            <Field label="Phone" name="phone" defaultValue={savedAddress?.phone || defaults?.phone} autoComplete="tel" error={state.fieldErrors?.phone} />
            <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
              Country
              <select
                name="country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className={storeFieldClass}
                aria-invalid={state.fieldErrors?.country ? true : undefined}
              >
                {COUNTRIES.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
              {state.fieldErrors?.country ? <span className="text-sm text-rose-400">{state.fieldErrors.country}</span> : null}
            </label>
            <div className="sm:col-span-2">
              <Field label="Address" name="address1" defaultValue={savedAddress?.address1 || defaults?.address} autoComplete="address-line1" error={state.fieldErrors?.address1} />
            </div>
            {country === "IN" ? (
              <div className="grid gap-2 sm:col-span-2">
                <Field
                  label="PIN code"
                  name="postalCode"
                  defaultValue={savedAddress?.postalCode}
                  autoComplete="postal-code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit PIN — city & state fill automatically"
                  error={state.fieldErrors?.postalCode}
                  onChange={(event) => lookupPin(event.currentTarget)}
                />
                {pinLookup.message ? (
                  <p
                    aria-live="polite"
                    className={`text-sm ${
                      pinLookup.status === "ok" ? "text-emerald-400" : pinLookup.status === "error" ? "text-rose-300" : "text-[#9a9080]"
                    }`}
                  >
                    {pinLookup.status === "ok" ? `✓ Delivering to ${pinLookup.message}` : pinLookup.message}
                  </p>
                ) : null}
                {pinLookup.areas.length ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#8a8276]">Your area:</span>
                    {pinLookup.areas.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={(event) => pickArea(event.currentTarget, area)}
                        className="rounded-full border border-[#d4af37]/30 px-3 py-1 text-xs font-medium text-[#e8d48a] transition hover:border-[#d4af37] hover:bg-[#d4af37]/10"
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <Field label="Apartment, suite (optional)" name="address2" defaultValue={savedAddress?.address2} autoComplete="address-line2" error={state.fieldErrors?.address2} />
            </div>
            <Field label="City" name="city" defaultValue={savedAddress?.city} autoComplete="address-level2" error={state.fieldErrors?.city} />
            {country === "IN" ? (
              <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
                State
                <select
                  name="region"
                  defaultValue={savedAddress?.region || ""}
                  autoComplete="address-level1"
                  className={storeFieldClass}
                  aria-invalid={state.fieldErrors?.region ? true : undefined}
                  required
                >
                  <option value="" disabled>
                    Select state
                  </option>
                  {INDIA_STATES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                {state.fieldErrors?.region ? <span className="text-sm text-rose-400">{state.fieldErrors.region}</span> : null}
              </label>
            ) : (
              <Field label="State or region" name="region" defaultValue={savedAddress?.region} autoComplete="address-level1" error={state.fieldErrors?.region} />
            )}
            {country !== "IN" ? (
              <Field label="Postal code" name="postalCode" defaultValue={savedAddress?.postalCode} autoComplete="postal-code" error={state.fieldErrors?.postalCode} />
            ) : null}
          </div>

          <div className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
            <p className="text-sm font-semibold text-[#f3eee4]">Promo code</p>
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
                <button type="button" onClick={clearPromo} className="text-sm font-medium text-[#9a9080] hover:text-[#e8d48a]">
                  Clear
                </button>
              ) : null}
            </div>
            {promoMessage ? (
              <p className={`mt-2 text-sm ${promoApplied ? "text-emerald-400" : "text-rose-300"}`}>{promoMessage}</p>
            ) : null}
            {state.fieldErrors?.promoCode ? <p className="mt-2 text-sm text-rose-300">{state.fieldErrors.promoCode}</p> : null}
          </div>

          {taxNote ? <p className="text-xs text-[#8a8276]">{taxNote}</p> : null}
          <button className={storeButtonClass} disabled={!lines || loading}>Continue to payment gateway</button>
          <Link href="/cart" className="text-center text-sm font-medium text-[#9a9080] hover:text-[#e8d48a]">← Back to cart</Link>
        </form>
      </div>
      <OrderSummary
        items={priced}
        cart={shop.cart}
        subtotal={subtotal}
        shipping={shipping}
        discountCents={discountCents}
        bundleDiscountCents={bundleDiscountCents}
        bundleLabel={bundleApplies && bundle ? `Bundle (${bundle.percent}% off ${bundle.minQty}+ items)` : ""}
        promoCode={promoApplied}
        loading={!shop.ready || loading}
        catalogError={catalogError}
        shippingNote={freeShippingNote(rates)}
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
    <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
      {label}
      <input name={name} required={name !== "address2"} className={storeFieldClass} {...props} />
      {error ? <span className="text-rose-300">{error}</span> : null}
    </label>
  );
}

export function OrderSummary({
  items,
  cart,
  subtotal,
  shipping,
  discountCents = 0,
  bundleDiscountCents = 0,
  bundleLabel = "",
  promoCode = "",
  loading,
  catalogError = false,
  shippingNote,
}: {
  items: CatalogCard[];
  cart: CartLine[];
  subtotal: number;
  shipping: number;
  discountCents?: number;
  bundleDiscountCents?: number;
  bundleLabel?: string;
  promoCode?: string;
  loading: boolean;
  catalogError?: boolean;
  shippingNote?: string;
}) {
  const total = Math.max(0, subtotal - bundleDiscountCents - discountCents) + shipping;
  return (
    <aside className="h-fit rounded-3xl border border-[#d4af37]/20 bg-[#12100c] p-5 lg:sticky lg:top-24">
      <h2 className="text-2xl font-semibold tracking-tight text-[#f3eee4]">Order summary</h2>
      {shippingNote ? <p className="mt-2 text-xs text-[#9a9080]">{shippingNote}.</p> : null}
      {loading ? <p className="mt-4 text-sm text-[#9a9080]">Loading your cart…</p> : null}
      {!loading && catalogError ? (
        <p className="mt-4 text-sm text-rose-300" role="alert">
          Couldn’t load your cart. Refresh and try again.
        </p>
      ) : null}
      {!loading && !catalogError && !items.length ? (
        <p className="mt-4 text-sm text-[#9a9080]">
          Your cart has no priced puzzles. <Link href="/puzzles" className="font-semibold text-[#e8d48a] underline">Browse puzzles</Link>
        </p>
      ) : null}
      <ul className="mt-4 space-y-3">
        {items.map((item) => {
          const qty = cart.find((line) => catalogKey(line) === catalogKey(item))?.qty ?? 1;
          return (
            <li key={item.id} className="flex gap-3">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#1a1612]">
                <Cover src={item.image} alt="" sizes="64px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#f3eee4]">{item.title}</span>
                <span className="block text-xs text-[#9a9080]">Qty {qty}</span>
              </span>
              <span className="text-sm font-semibold text-[#f3eee4]">{formatMoney((item.priceCents ?? 0) * qty)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-[#d4af37]/15 pt-4 text-sm">
        <div className="flex justify-between text-[#9a9080]"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
        {bundleDiscountCents > 0 ? (
          <div className="flex justify-between text-emerald-400"><dt>{bundleLabel || "Bundle discount"}</dt><dd>−{formatMoney(bundleDiscountCents)}</dd></div>
        ) : null}
        {discountCents > 0 ? (
          <div className="flex justify-between text-emerald-400">
            <dt>Discount{promoCode ? ` (${promoCode})` : ""}</dt>
            <dd>−{formatMoney(discountCents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between text-[#9a9080]"><dt>Shipping</dt><dd>{shipping ? formatMoney(shipping) : "Free"}</dd></div>
        <div className="flex justify-between text-base font-semibold text-[#f3eee4]"><dt>Total</dt><dd>{formatMoney(total)}</dd></div>
      </dl>
    </aside>
  );
}
