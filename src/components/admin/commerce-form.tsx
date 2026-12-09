"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateCommerce } from "@/lib/actions/settings";
import { CheckField, FormError, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { centsToDollars } from "@/lib/utils";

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

  return (
    <form action={action} className="grid max-w-3xl gap-4">
      {saved ? <p className="rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">Commerce settings saved.</p> : null}
      <FormError message={state.ok ? undefined : state.message} />

      <SelectField label="Currency" name="currency" defaultValue={settings.currency || "INR"} error={errors.currency}>
        <option value="INR">INR</option>
        <option value="USD">USD</option>
        <option value="EUR">EUR</option>
        <option value="GBP">GBP</option>
      </SelectField>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Free shipping at (amount)"
          name="freeShipping"
          inputMode="decimal"
          defaultValue={centsToDollars(settings.freeShippingCents)}
          error={errors.freeShipping}
        />
        <TextField
          label="Flat shipping (amount)"
          name="flatShipping"
          inputMode="decimal"
          defaultValue={centsToDollars(settings.flatShippingCents)}
          error={errors.flatShipping}
        />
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
      <TextField label="Order notify email" name="orderNotifyEmail" type="email" defaultValue={settings.orderNotifyEmail} error={errors.orderNotifyEmail} />

      <div className="flex flex-wrap gap-4">
        <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} />
        <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
        <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
        <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
      </div>

      <TextArea label="Shipping policy (optional)" name="shippingPolicy" rows={4} defaultValue={settings.shippingPolicy} error={errors.shippingPolicy} />
      <TextArea label="Returns policy (optional)" name="returnsPolicy" rows={4} defaultValue={settings.returnsPolicy} error={errors.returnsPolicy} />

      <SubmitButton>Save commerce settings</SubmitButton>
    </form>
  );
}
