"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateIntegrations } from "@/lib/actions/settings";
import { CheckField, FormStatus, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";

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
      {saved ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800" role="status">
          Integrations saved.
        </p>
      ) : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Gateway & alerts"
            description="Public keys only — keep secrets in server environment variables."
            tone="accent"
          >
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
            <p className="text-xs text-neutral-500">
              Razorpay and Stripe secret keys stay in server env — do not store them here.
            </p>
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Payment methods">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="UPI" name="enableUpi" defaultChecked={settings.enableUpi} error={errors.enableUpi} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Card" name="enableCard" defaultChecked={settings.enableCard} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Netbanking" name="enableNetbanking" defaultChecked={settings.enableNetbanking} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Wallet" name="enableWallet" defaultChecked={settings.enableWallet} />
              </div>
            </div>
            {errors.enableUpi ? <p className="text-sm text-rose-600">Enable at least one payment method.</p> : null}
            <SubmitButton>Save integrations</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
