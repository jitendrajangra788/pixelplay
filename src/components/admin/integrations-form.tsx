"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateIntegrations } from "@/lib/actions/settings";
import { CheckField, FormStatus, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";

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
    <form action={action}>
      <AdminFormStack cols={2}>
        {saved ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 xl:col-span-2" role="status">
            Integrations saved.
          </p>
        ) : null}
        <div className="xl:col-span-2">
          <FormStatus state={state} />
        </div>
        <AdminFormCard title="1. Gateway & alerts" description="Public keys only — secrets env me rakho.">
          <TextField
            label="Demo gateway name"
            name="paymentGatewayName"
            defaultValue={settings.paymentGatewayName}
            error={errors.paymentGatewayName}
          />
          <TextField
            label="Order notify email"
            name="orderNotifyEmail"
            type="email"
            defaultValue={settings.orderNotifyEmail}
            error={errors.orderNotifyEmail}
          />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <TextField
              label="Razorpay Key ID"
              name="razorpayKeyId"
              defaultValue={settings.razorpayKeyId}
              error={errors.razorpayKeyId}
              placeholder="rzp_live_…"
            />
            <TextField
              label="Stripe publishable key"
              name="stripePublishableKey"
              defaultValue={settings.stripePublishableKey}
              error={errors.stripePublishableKey}
              placeholder="pk_live_…"
            />
          </div>
          <p className="text-xs text-neutral-500">Razorpay / Stripe secrets server env me — yahan store mat karo.</p>
        </AdminFormCard>
        <AdminFormCard title="2. Payment methods">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
            <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
            <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
            <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
          </div>
          {errors.enableUpi ? <p className="text-sm text-rose-600">Enable at least one payment method.</p> : null}
          <SubmitButton>Save integrations</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}
