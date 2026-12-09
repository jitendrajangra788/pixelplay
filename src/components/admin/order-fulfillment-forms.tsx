"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { restockCancelledOrder, updateOrderNote, updateOrderTracking } from "@/lib/actions/orders-admin";
import { FormError, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { buttonClass } from "@/lib/styles";

export function OrderTrackingForm({
  orderId,
  trackingCode,
  carrier,
  trackingUrl,
}: {
  orderId: string;
  trackingCode: string;
  carrier: string;
  trackingUrl: string;
}) {
  const [state, action] = useActionState(updateOrderTracking, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormError message={state.ok ? undefined : state.message} />
      {state.ok && state.message ? <p className="text-sm text-emerald-300">{state.message}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Tracking code" name="trackingCode" defaultValue={trackingCode} error={errors.trackingCode} />
        <TextField label="Carrier" name="carrier" defaultValue={carrier} error={errors.carrier} placeholder="Delhivery, Bluedart…" />
      </div>
      <TextField label="Tracking URL" name="trackingUrl" defaultValue={trackingUrl} error={errors.trackingUrl} />
      <SubmitButton>Save tracking</SubmitButton>
    </form>
  );
}

export function OrderNoteForm({ orderId, adminNote }: { orderId: string; adminNote: string }) {
  const [state, action] = useActionState(updateOrderNote, initialState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormError message={state.ok ? undefined : state.message} />
      {state.ok && state.message ? <p className="text-sm text-emerald-300">{state.message}</p> : null}
      <TextArea label="Internal note" name="adminNote" rows={4} defaultValue={adminNote} error={state.fieldErrors?.adminNote} />
      <SubmitButton>Save note</SubmitButton>
    </form>
  );
}

export function RestockOrderButton({ orderId, restocked }: { orderId: string; restocked: boolean }) {
  const [state, action] = useActionState(restockCancelledOrder, initialState);
  if (restocked) return <p className="text-sm text-muted">Inventory already restocked.</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <button className={buttonClass}>Restock inventory</button>
      {state.message ? <span className={`text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
