"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SelectField, SubmitButton, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
import { toDatetimeLocalValue } from "@/lib/content-visibility";
import { centsToDollars } from "@/lib/utils";

export function PromoForm({
  action,
  promo,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  promo?: {
    id: string;
    code: string;
    label: string;
    type: string;
    percentOff: number;
    amountCents: number;
    minSubtotalCents: number;
    usageLimit: number | null;
    oncePerEmail: boolean;
    active: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
  };
}) {
  const [state, formAction] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction}>
      {promo ? <input type="hidden" name="id" value={promo.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard title="Offer" description="This code applies at checkout on the storefront." tone="accent">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField label="Code" name="code" defaultValue={promo?.code} error={errors.code} required placeholder="WELCOME10" />
              <TextField label="Label" name="label" defaultValue={promo?.label} error={errors.label} placeholder="Welcome discount" />
            </div>
            <SelectField label="Type" name="type" defaultValue={promo?.type ?? "percent"} error={errors.type}>
              <option value="percent">Percent off</option>
              <option value="fixed">Fixed amount off</option>
              <option value="free_shipping">Free shipping</option>
            </SelectField>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField label="Percent off" name="percentOff" type="number" min={1} max={100} defaultValue={promo?.percentOff || ""} error={errors.percentOff} />
              <TextField
                label="Fixed amount (INR)"
                name="amount"
                inputMode="decimal"
                defaultValue={promo?.amountCents ? centsToDollars(promo.amountCents) : ""}
                error={errors.amount}
              />
              <TextField
                label="Min subtotal (INR)"
                name="minSubtotal"
                inputMode="decimal"
                defaultValue={promo?.minSubtotalCents ? centsToDollars(promo.minSubtotalCents) : ""}
                error={errors.minSubtotal}
              />
              <TextField label="Usage limit" name="usageLimit" type="number" min={1} defaultValue={promo?.usageLimit ?? ""} error={errors.usageLimit} />
            </div>
          </AdminFormCard>

          <AdminFormCard title="Schedule" description="Leave blank for always-on within Active.">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField label="Starts at" name="startsAt" type="datetime-local" defaultValue={toDatetimeLocalValue(promo?.startsAt)} error={errors.startsAt} />
              <TextField label="Ends at" name="endsAt" type="datetime-local" defaultValue={toDatetimeLocalValue(promo?.endsAt)} error={errors.endsAt} />
            </div>
          </AdminFormCard>
        </AdminFormMain>

        <AdminFormAside>
          <AdminFormCard title="Rules">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Once per email" name="oncePerEmail" defaultChecked={promo?.oncePerEmail} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Active" name="active" defaultChecked={promo?.active ?? true} />
              </div>
            </div>
            <SubmitButton>{promo ? "Save promo" : "Create promo"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
