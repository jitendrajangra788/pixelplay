"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateIntegrations } from "@/lib/actions/settings";
import { CheckField, FormStatus, SubmitButton, TextField } from "@/components/admin/fields";

export function IntegrationsForm({
  settings,
  saved,
}: {
  settings: {
    paymentGatewayName: string;
    enableUpi: boolean;
    enableCard: boolean;
    enableNetbanking: boolean;
    enableWallet: boolean;
    orderNotifyEmail: string;
    razorpayKeyId: string;
    stripePublishableKey: string;
  };
  saved?: boolean;
}) {
  const [state, action] = useActionState(updateIntegrations, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid max-w-3xl gap-4">
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          Integrations saved.
        </p>
      ) : null}
      <FormStatus state={state} />
      <TextField label="Demo gateway display name" name="paymentGatewayName" defaultValue={settings.paymentGatewayName} error={errors.paymentGatewayName} />
      <TextField label="Order notify email" name="orderNotifyEmail" type="email" defaultValue={settings.orderNotifyEmail} error={errors.orderNotifyEmail} />
      <TextField label="Razorpay Key ID (public)" name="razorpayKeyId" defaultValue={settings.razorpayKeyId} error={errors.razorpayKeyId} placeholder="rzp_live_…" />
      <TextField label="Stripe publishable key" name="stripePublishableKey" defaultValue={settings.stripePublishableKey} error={errors.stripePublishableKey} placeholder="pk_live_…" />
      <p className="text-xs text-muted">Secrets (Razorpay secret / Stripe secret) stay in server env — never store them here.</p>
      <div>
        <div className="flex flex-wrap gap-4">
          <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
          <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
          <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
          <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
        </div>
        {errors.enableUpi ? <p className="mt-2 text-sm text-rose-600">Enable at least one payment method before saving.</p> : null}
      </div>
      <SubmitButton>Save integrations</SubmitButton>
    </form>
  );
}
