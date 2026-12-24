"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { initialState } from "@/lib/action-state";
import { updateCommerce } from "@/lib/actions/settings";
import { CheckField, FormStatus, MobileSaveBar, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";
import { shippingFor } from "@/lib/shipping";
import { centsToDollars, cn, dollarsToCents, formatMoney, moneyParts } from "@/lib/utils";

function parseMoneyInput(value: string) {
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function MoneyText({ cents, freeLabel = "Free" }: { cents: number; freeLabel?: string }) {
  if (!cents) return <span className="font-semibold text-emerald-700">{freeLabel}</span>;
  const { symbol, amount } = moneyParts(cents);
  return (
    <span className="inline-flex items-baseline gap-0.5 font-sans font-semibold tabular-nums text-neutral-900">
      <span className="text-[0.85em]">{symbol}</span>
      <span>{amount}</span>
    </span>
  );
}

export function CommerceForm({
  settings,
  saved,
}: {
  settings: {
    currency: string;
    freeShippingCents: number;
    flatShippingCents: number;
    defaultTaxPercent: number;
    taxEnabled: boolean;
    paymentGatewayName: string;
    enableUpi: boolean;
    enableCard: boolean;
    enableNetbanking: boolean;
    enableWallet: boolean;
    orderNotifyEmail: string;
    shippingPolicy: string;
    returnsPolicy: string;
    bundleMinQty: number;
    bundleDiscountPercent: number;
  };
  saved?: boolean;
}) {
  const [state, action] = useActionState(updateCommerce, initialState);
  const errors = state.fieldErrors ?? {};
  const [flatInput, setFlatInput] = useState(centsToDollars(settings.flatShippingCents));
  const [freeInput, setFreeInput] = useState(centsToDollars(settings.freeShippingCents));
  const [bundleQtyInput, setBundleQtyInput] = useState(settings.bundleMinQty ? String(settings.bundleMinQty) : "");
  const [bundlePctInput, setBundlePctInput] = useState(settings.bundleDiscountPercent ? String(settings.bundleDiscountPercent) : "");

  const flatCents = dollarsToCents(String(parseMoneyInput(flatInput)));
  const freeCents = dollarsToCents(String(parseMoneyInput(freeInput)));
  const samples = useMemo(() => {
    const rates = { flatShippingCents: flatCents, freeShippingCents: freeCents };
    const points = [0, Math.max(10000, Math.floor(freeCents / 2)), freeCents, freeCents + 10000].filter(
      (value, index, all) => all.indexOf(value) === index,
    );
    return points.map((subtotal) => ({
      subtotal,
      shipping: shippingFor(subtotal, rates),
    }));
  }, [flatCents, freeCents]);

  const shippingOff = flatCents === 0;
  const notifyConfigured = Boolean(settings.orderNotifyEmail?.trim());

  return (
    <form action={action} className="space-y-4">
      {saved ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
          Commerce settings saved.
        </p>
      ) : null}
      <FormStatus state={state} />

      <AdminFormStack cols={2}>
        <AdminFormCard
          title="Currency & shipping"
          description="Set store currency and how checkout calculates delivery charges."
        >
          <SelectField label="Currency" name="currency" defaultValue={settings.currency || "INR"} error={errors.currency}>
            <option value="INR">INR — Indian Rupee</option>
            <option value="USD">USD — US Dollar</option>
            <option value="EUR">EUR — Euro</option>
            <option value="GBP">GBP — British Pound</option>
          </SelectField>

          <div
            className={cn(
              "flex items-start gap-3 rounded-2xl border px-3.5 py-3",
              shippingOff ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                shippingOff ? "bg-emerald-600 text-white" : "bg-amber-500 text-white",
              )}
            >
              {shippingOff ? "₹0" : "₹"}
            </span>
            <div className="min-w-0">
              <p className={cn("text-sm font-semibold", shippingOff ? "text-emerald-950" : "text-amber-950")}>
                {shippingOff ? "Free shipping on every order" : "Flat shipping rate enabled"}
              </p>
              <p className={cn("mt-0.5 text-xs leading-5", shippingOff ? "text-emerald-800/90" : "text-amber-900/90")}>
                {shippingOff
                  ? "Checkout shows ₹0 delivery. To charge shipping, enter a flat amount below."
                  : `Orders under ${formatMoney(freeCents)} pay ${formatMoney(flatCents)}. At or above the free threshold, delivery is free.`}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Free shipping threshold"
              name="freeShipping"
              inputMode="decimal"
              value={freeInput}
              onChange={(event) => setFreeInput(event.target.value)}
              error={errors.freeShipping}
              hint={shippingOff ? "Not used while flat shipping is 0" : "Cart total at/above this = free delivery"}
            />
            <TextField
              label="Flat shipping charge"
              name="flatShipping"
              inputMode="decimal"
              value={flatInput}
              onChange={(event) => setFlatInput(event.target.value)}
              error={errors.flatShipping}
              hint="Use 0 for always-free shipping"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-neutral-100 bg-[#fafafa] px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Checkout preview</p>
              <p className="text-[11px] text-neutral-400">Live from the fields above</p>
            </div>
            <div className="divide-y divide-neutral-100">
              <div className="grid grid-cols-[1.2fr_1fr] gap-2 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                <span>Order subtotal</span>
                <span className="text-right">Shipping</span>
              </div>
              {samples.map((row) => (
                <div key={row.subtotal} className="grid grid-cols-[1.2fr_1fr] items-center gap-2 px-3.5 py-2.5 text-sm">
                  <MoneyText cents={row.subtotal} freeLabel={formatMoney(0)} />
                  <span className="text-right">
                    <MoneyText cents={row.shipping} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </AdminFormCard>

        <AdminFormCard
          title="Tax & payments"
          description="Checkout tax note, gateway label, and accepted online methods."
        >
          <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
            <TextField
              label="Default tax %"
              name="defaultTaxPercent"
              inputMode="decimal"
              defaultValue={settings.defaultTaxPercent ? String(settings.defaultTaxPercent) : ""}
              error={errors.defaultTaxPercent}
              hint="Display note only — not auto-charged"
            />
            <div className="rounded-xl border border-neutral-200 bg-[#fafafa] px-3 py-2.5">
              <CheckField label="Show tax note at checkout" name="taxEnabled" defaultChecked={settings.taxEnabled} />
            </div>
          </div>

          <TextField
            label="Payment gateway name"
            name="paymentGatewayName"
            defaultValue={settings.paymentGatewayName}
            error={errors.paymentGatewayName}
            hint="Shown to customers on the payment step"
          />

          <TextField
            label="Order notify email"
            name="orderNotifyEmail"
            type="email"
            defaultValue={settings.orderNotifyEmail}
            error={errors.orderNotifyEmail}
            hint="Where paid-order alerts are logged / emailed"
          />

          <div
            className={cn(
              "rounded-xl border px-3.5 py-2.5 text-xs",
              notifyConfigured ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-neutral-200 bg-[#fafafa] text-neutral-600",
            )}
          >
            {notifyConfigured ? "Notify email is set." : "No notify email yet."}{" "}
            <Link href="/admin/integrations" className="inline-flex items-center gap-0.5 font-semibold text-[#8f7320] hover:underline">
              View Integrations
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
            </Link>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">Accepted methods</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5">
                <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5">
                <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5">
                <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5">
                <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
              </div>
            </div>
            {errors.enableUpi ? <p className="mt-2 text-sm text-rose-600">Enable at least one payment method.</p> : null}
          </div>

          <div className="border-t border-neutral-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">Bundle / combo offer</p>
            <p className="mt-1 text-xs leading-5 text-neutral-500">
              Automatic discount when the cart holds enough items — applies before any promo code.
              Leave both at 0 to switch off.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <TextField
                label="Min items for bundle"
                name="bundleMinQty"
                inputMode="numeric"
                value={bundleQtyInput}
                onChange={(event) => setBundleQtyInput(event.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                error={errors.bundleMinQty}
                hint="Example: 2 = discount on 2+ puzzles"
              />
              <TextField
                label="Bundle discount %"
                name="bundleDiscountPercent"
                inputMode="numeric"
                value={bundlePctInput}
                onChange={(event) => setBundlePctInput(event.target.value.replace(/[^\d]/g, "").slice(0, 3))}
                error={errors.bundleDiscountPercent}
                hint="Example: 10 = 10% off"
              />
            </div>
            {Number(bundleQtyInput) > 0 && Number(bundlePctInput) > 0 ? (
              <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-5 text-emerald-900">
                Customers automatically get <strong>{bundlePctInput}% off</strong> when their cart has{" "}
                <strong>{bundleQtyInput}+ items</strong>. Shown in cart and checkout totals.
              </p>
            ) : (
              <p className="mt-3 rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-2.5 text-xs leading-5 text-neutral-500">
                Bundle offer is off. Set both values to switch it on.
              </p>
            )}
          </div>
        </AdminFormCard>

        <AdminFormCard
          title="Store policies"
          description="Shown on Shipping & returns. Keep exchange-only / online-pay rules clear."
          className="xl:col-span-2"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <TextArea
              label="Shipping policy"
              name="shippingPolicy"
              rows={5}
              defaultValue={settings.shippingPolicy}
              error={errors.shippingPolicy}
            />
            <TextArea
              label="Returns / exchange policy"
              name="returnsPolicy"
              rows={5}
              defaultValue={settings.returnsPolicy}
              error={errors.returnsPolicy}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <p className="text-xs text-neutral-500">Changes apply on the next storefront load.</p>
            <SubmitButton>Save commerce settings</SubmitButton>
          </div>
        </AdminFormCard>
      </AdminFormStack>
      <MobileSaveBar>Save commerce settings</MobileSaveBar>
    </form>
  );
}
