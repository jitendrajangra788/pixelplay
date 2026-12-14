"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { initialState } from "@/lib/action-state";
import { updateCommerce } from "@/lib/actions/settings";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { shippingFor } from "@/lib/shipping";
import { centsToDollars, dollarsToCents, formatMoney } from "@/lib/utils";

function parseMoneyInput(value: string) {
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) && n >= 0 ? n : 0;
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
  };
  saved?: boolean;
}) {
  const [state, action] = useActionState(updateCommerce, initialState);
  const errors = state.fieldErrors ?? {};
  const [flatInput, setFlatInput] = useState(centsToDollars(settings.flatShippingCents));
  const [freeInput, setFreeInput] = useState(centsToDollars(settings.freeShippingCents));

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
    <form action={action} className="grid max-w-3xl gap-4">
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          Commerce settings saved.
        </p>
      ) : null}
      <FormStatus state={state} />

      <SelectField label="Currency" name="currency" defaultValue={settings.currency || "INR"} error={errors.currency}>
        <option value="INR">INR</option>
        <option value="USD">USD</option>
        <option value="EUR">EUR</option>
        <option value="GBP">GBP</option>
      </SelectField>

      <div
        className={`rounded-2xl border px-4 py-3 text-sm ${
          shippingOff ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        {shippingOff ? (
          <>
            <p className="font-semibold">Shipping charge is off</p>
            <p className="mt-1 text-emerald-800/90">
              Checkout adds ₹0 shipping on every order. Set a flat shipping amount below when you want to charge delivery.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">Flat shipping active</p>
            <p className="mt-1 text-amber-900/90">
              Orders under {formatMoney(freeCents)} pay {formatMoney(flatCents)}. At/above the threshold shipping is free.
            </p>
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Free shipping at (amount)"
          name="freeShipping"
          inputMode="decimal"
          value={freeInput}
          onChange={(event) => setFreeInput(event.target.value)}
          error={errors.freeShipping}
          hint={shippingOff ? "Unused while flat shipping is 0." : "Carts at or above this amount ship free."}
        />
        <TextField
          label="Flat shipping (amount)"
          name="flatShipping"
          inputMode="decimal"
          value={flatInput}
          onChange={(event) => setFlatInput(event.target.value)}
          error={errors.flatShipping}
          hint="Use 0 for free shipping on all orders."
        />
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-[#fafafa] px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">Checkout preview</p>
        <ul className="mt-2 space-y-1.5 text-sm text-neutral-700">
          {samples.map((row) => (
            <li key={row.subtotal} className="flex justify-between gap-3">
              <span>Subtotal {formatMoney(row.subtotal)}</span>
              <span className="font-medium tabular-nums">
                Ship {row.shipping ? formatMoney(row.shipping) : "Free"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Default tax %"
          name="defaultTaxPercent"
          inputMode="decimal"
          defaultValue={settings.defaultTaxPercent ? String(settings.defaultTaxPercent) : ""}
          error={errors.defaultTaxPercent}
        />
        <div className="flex items-end pb-2">
          <CheckField label="Show tax note at checkout (display only for now)" name="taxEnabled" defaultChecked={settings.taxEnabled} />
        </div>
      </div>

      <TextField label="Payment gateway name" name="paymentGatewayName" defaultValue={settings.paymentGatewayName} error={errors.paymentGatewayName} />

      <div className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
        <TextField
          label="Order notify email"
          name="orderNotifyEmail"
          type="email"
          defaultValue={settings.orderNotifyEmail}
          error={errors.orderNotifyEmail}
          hint={
            notifyConfigured
              ? "Paid-order alerts can use this address. Gateway keys live under Integrations."
              : "Optional — add an inbox for paid-order alerts, or configure gateways in Integrations."
          }
        />
        <p className="mt-2 text-xs text-neutral-500">
          {notifyConfigured ? (
            <>
              Notify email configured ·{" "}
              <Link href="/admin/integrations" className="font-medium text-[#9a7b1f] hover:underline">
                Open Integrations
              </Link>
            </>
          ) : (
            <>
              No notify email yet ·{" "}
              <Link href="/admin/integrations" className="font-medium text-[#9a7b1f] hover:underline">
                Check Integrations status
              </Link>
            </>
          )}
        </p>
      </div>

      <div>
        <div className="flex flex-wrap gap-4">
          <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
          <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
          <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
          <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
        </div>
        {errors.enableUpi ? <p className="mt-2 text-sm text-rose-600">Enable at least one payment method before saving.</p> : null}
      </div>

      <TextArea label="Shipping policy (optional)" name="shippingPolicy" rows={4} defaultValue={settings.shippingPolicy} error={errors.shippingPolicy} />
      <TextArea label="Returns policy (optional)" name="returnsPolicy" rows={4} defaultValue={settings.returnsPolicy} error={errors.returnsPolicy} />

      <SubmitButton>Save commerce settings</SubmitButton>
    </form>
  );
}
