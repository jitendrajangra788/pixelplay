"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { initialState } from "@/lib/action-state";
import {
  refundOrder,
  restockCancelledOrder,
  shipWithShiprocket,
  syncShiprocketTracking,
  updateOrderNote,
  updateOrderTracking,
} from "@/lib/actions/orders-admin";
import { CheckField, FormStatus, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { buttonClass, compactGhostButtonClass, dangerButtonClass } from "@/lib/styles";
import { formatMoney } from "@/lib/utils";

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
    <form action={action} className="grid gap-2.5">
      <input type="hidden" name="orderId" value={orderId} />
      <FormStatus state={state} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <TextField label="Tracking code" name="trackingCode" defaultValue={trackingCode} error={errors.trackingCode} />
        <TextField label="Carrier" name="carrier" defaultValue={carrier} error={errors.carrier} placeholder="Delhivery, Bluedart…" />
      </div>
      <TextField label="Tracking URL" name="trackingUrl" defaultValue={trackingUrl} error={errors.trackingUrl} placeholder="https://…" />
      <div className="flex justify-end">
        <SubmitButton>Save tracking</SubmitButton>
      </div>
    </form>
  );
}

export function OrderNoteForm({ orderId, adminNote }: { orderId: string; adminNote: string }) {
  const [state, action] = useActionState(updateOrderNote, initialState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormStatus state={state} />
      <TextArea label="Internal note" name="adminNote" rows={3} defaultValue={adminNote} error={state.fieldErrors?.adminNote} />
      <SubmitButton>Save note</SubmitButton>
    </form>
  );
}

export function RefundOrderForm({
  orderId,
  refundableCents,
  refundedCents,
  razorpay,
  cancelled,
}: {
  orderId: string;
  refundableCents: number;
  refundedCents: number;
  razorpay: boolean;
  cancelled: boolean;
}) {
  const [state, action] = useActionState(refundOrder, initialState);
  const errors = state.fieldErrors ?? {};
  if (refundableCents <= 0) {
    return <p className="text-sm text-emerald-700">Fully refunded ({formatMoney(refundedCents)}).</p>;
  }
  return (
    <form
      action={action}
      className="grid gap-2.5"
      onSubmit={(event) => {
        if (!window.confirm("Issue this refund? This cannot be undone.")) event.preventDefault();
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <FormStatus state={state} />
      {refundedCents > 0 ? (
        <p className="text-xs text-neutral-500">Already refunded {formatMoney(refundedCents)}.</p>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2.5">
        <TextField
          label="Amount (₹)"
          name="amount"
          inputMode="decimal"
          defaultValue={(refundableCents / 100).toFixed(2)}
          error={errors.amount}
        />
        <TextField label="Reason" name="reason" placeholder="Damaged, returned…" />
      </div>
      {!cancelled ? <CheckField label="Also cancel order + restock items" name="cancel" defaultChecked /> : null}
      <p className="text-[11px] leading-5 text-neutral-500">
        {razorpay
          ? "Money goes back through Razorpay to the customer's original payment method."
          : "No Razorpay payment on this order — this records a manual refund. Send the money yourself (UPI / bank)."}
      </p>
      <PendingButton className={dangerButtonClass} pendingLabel="Refunding…">
        Refund
      </PendingButton>
    </form>
  );
}

export function ShiprocketPanel({
  orderId,
  status,
  configured,
  trackingCode,
  labelUrl,
}: {
  orderId: string;
  status: string;
  configured: boolean;
  trackingCode: string;
  labelUrl: string;
}) {
  const [shipState, shipAction] = useActionState(shipWithShiprocket, initialState);
  const [syncState, syncAction] = useActionState(syncShiprocketTracking, initialState);
  const canShip = status === "paid" || status === "packing";

  if (!configured) {
    return (
      <p className="text-xs leading-5 text-neutral-500">
        Connect Shiprocket to get an AWB, label and pickup in one click. Add <code>SHIPROCKET_EMAIL</code> and{" "}
        <code>SHIPROCKET_PASSWORD</code> to the server <code>.env</code> — see{" "}
        <Link href="/admin/integrations" className="font-semibold text-[#8f7320] hover:underline">
          Integrations
        </Link>
        .
      </p>
    );
  }

  return (
    <div className="grid gap-2.5">
      <FormStatus state={shipState} />
      <FormStatus state={syncState} />
      <div className="flex flex-wrap gap-2">
        {canShip ? (
          <form action={shipAction}>
            <input type="hidden" name="orderId" value={orderId} />
            <PendingButton className={buttonClass} pendingLabel="Booking courier…">
              Ship with Shiprocket
            </PendingButton>
          </form>
        ) : null}
        {labelUrl ? (
          <a href={labelUrl} target="_blank" rel="noreferrer" className={compactGhostButtonClass}>
            Download label
          </a>
        ) : null}
        {trackingCode && status === "shipped" ? (
          <form action={syncAction}>
            <input type="hidden" name="orderId" value={orderId} />
            <PendingButton className={compactGhostButtonClass} pendingLabel="Checking…">
              Sync tracking
            </PendingButton>
          </form>
        ) : null}
      </div>
      {canShip ? (
        <p className="text-[11px] text-neutral-500">Creates the shipment, assigns the cheapest courier, prints the label and requests pickup.</p>
      ) : null}
    </div>
  );
}

function PendingButton({
  children,
  pendingLabel,
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </button>
  );
}

export function RestockOrderButton({ orderId, restocked }: { orderId: string; restocked: boolean }) {
  const [state, action] = useActionState(restockCancelledOrder, initialState);
  if (restocked) return <p className="text-sm text-muted">Inventory already restocked.</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <button className={buttonClass}>Restock inventory</button>
      {state.message ? (
        <span className={`text-xs ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</span>
      ) : null}
    </form>
  );
}
