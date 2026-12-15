"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { initialState } from "@/lib/action-state";
import { updateCommerce } from "@/lib/actions/settings";
import { CheckField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";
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
    <form action={action}>
      <AdminFormStack cols={2}>
        {saved ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 xl:col-span-2" role="status">
            Commerce settings saved.
          </p>
        ) : null}
        <div className="xl:col-span-2">
          <FormStatus state={state} />
        </div>

        <AdminFormCard title="1. Currency & shipping" description="Flat 0 = har order free shipping.">
          <SelectField label="Currency" name="currency" defaultValue={settings.currency || "INR"} error={errors.currency}>
            <option value="INR">INR</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </SelectField>
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
              shippingOff ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            {shippingOff ? (
              <>
                <p className="font-semibold">Shipping off</p>
                <p className="mt-0.5 text-xs text-emerald-800/90">Checkout pe ₹0 shipping. Charge chahiye to flat amount set karo.</p>
              </>
            ) : (
              <>
                <p className="font-semibold">Flat shipping on</p>
                <p className="mt-0.5 text-xs text-amber-900/90">
                  Under {formatMoney(freeCents)} → {formatMoney(flatCents)}. At/above → free.
                </p>
              </>
            )}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <TextField
              label="Free shipping at"
              name="freeShipping"
              inputMode="decimal"
              value={freeInput}
              onChange={(event) => setFreeInput(event.target.value)}
              error={errors.freeShipping}
              hint={shippingOff ? "Unused while flat is 0" : "At/above = free ship"}
            />
            <TextField
              label="Flat shipping"
              name="flatShipping"
              inputMode="decimal"
              value={flatInput}
              onChange={(event) => setFlatInput(event.target.value)}
              error={errors.flatShipping}
              hint="0 = always free"
            />
          </div>
          <div className="rounded-lg border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Checkout preview</p>
            <ul className="mt-1.5 space-y-1 text-sm text-neutral-700">
              {samples.map((row) => (
                <li key={row.subtotal} className="flex justify-between gap-3">
                  <span>Subtotal {formatMoney(row.subtotal)}</span>
                  <span className="font-medium tabular-nums">{row.shipping ? formatMoney(row.shipping) : "Free"}</span>
                </li>
              ))}
            </ul>
          </div>
        </AdminFormCard>

        <AdminFormCard title="2. Tax & payments">
          <div className="grid gap-2.5 sm:grid-cols-2 sm:items-end">
            <TextField
              label="Default tax %"
              name="defaultTaxPercent"
              inputMode="decimal"
              defaultValue={settings.defaultTaxPercent ? String(settings.defaultTaxPercent) : ""}
              error={errors.defaultTaxPercent}
            />
            <CheckField label="Show tax note at checkout" name="taxEnabled" defaultChecked={settings.taxEnabled} />
          </div>
          <TextField label="Payment gateway name" name="paymentGatewayName" defaultValue={settings.paymentGatewayName} error={errors.paymentGatewayName} />
          <TextField
            label="Order notify email"
            name="orderNotifyEmail"
            type="email"
            defaultValue={settings.orderNotifyEmail}
            error={errors.orderNotifyEmail}
            hint={notifyConfigured ? "Paid-order alerts" : "Optional — or set in Integrations"}
          />
          <p className="text-xs text-neutral-500">
            {notifyConfigured ? "Notify email set · " : "No notify email · "}
            <Link href="/admin/integrations" className="font-medium text-[#9a7b1f] hover:underline">
              Integrations
            </Link>
          </p>
          <div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
              <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
              <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
              <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
            </div>
            {errors.enableUpi ? <p className="mt-1.5 text-sm text-rose-600">Enable at least one payment method.</p> : null}
          </div>
        </AdminFormCard>

        <AdminFormCard title="3. Policies (optional)" className="xl:col-span-2">
          <div className="grid gap-3 lg:grid-cols-2">
            <TextArea label="Shipping policy" name="shippingPolicy" rows={4} defaultValue={settings.shippingPolicy} error={errors.shippingPolicy} />
            <TextArea label="Returns policy" name="returnsPolicy" rows={4} defaultValue={settings.returnsPolicy} error={errors.returnsPolicy} />
          </div>
          <SubmitButton>Save commerce settings</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}
