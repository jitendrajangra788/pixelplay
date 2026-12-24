"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Ellipsis, PackageCheck } from "lucide-react";
import { FormStatus } from "@/components/admin/fields";
import { initialState } from "@/lib/action-state";
import { updateOrderStatus } from "@/lib/actions/orders-admin";
import { ORDER_STATUSES, normalizeStatus, statusLabel } from "@/lib/order-tracking";
import { compactButtonClass, compactGhostButtonClass, fieldClass } from "@/lib/styles";
import { useDismissible } from "@/lib/use-dismissible";
import { cn } from "@/lib/utils";

const FLOW = ["paid", "packing", "shipped", "delivered"] as const;

function nextFulfillmentStep(status: string) {
  const current = normalizeStatus(status);
  if (current === "paid") return "packing" as const;
  if (current === "packing") return "shipped" as const;
  if (current === "shipped") return "delivered" as const;
  return null;
}

function stepMeta(step: (typeof FLOW)[number]) {
  switch (step) {
    case "paid":
      return { short: "Paid", action: null };
    case "packing":
      return { short: "Packing", action: "Start packing" };
    case "shipped":
      return { short: "Shipped", action: "Mark shipped" };
    case "delivered":
      return { short: "Delivered", action: "Mark delivered" };
  }
}

export function OrderStatusForm({
  orderId,
  status,
  showRestock = false,
  deliveredAt,
  shippedAt,
  packedAt,
  paidAt,
  compact = false,
  row = false,
}: {
  orderId: string;
  status: string;
  showRestock?: boolean;
  compact?: boolean;
  /** One-line list-row control: next-step button plus a menu with the full status picker. */
  row?: boolean;
  deliveredAt?: Date | string | null;
  shippedAt?: Date | string | null;
  packedAt?: Date | string | null;
  paidAt?: Date | string | null;
}) {
  const router = useRouter();
  const [state, action] = useActionState(updateOrderStatus, initialState);
  const [quickState, quickAction] = useActionState(updateOrderStatus, initialState);
  const [advanced, setAdvanced] = useState(false);
  const current = normalizeStatus(status);
  const next = nextFulfillmentStep(status);
  const feedback = state.message || quickState.message ? (state.message ? state : quickState) : state;
  const flowIndex = FLOW.indexOf(current as (typeof FLOW)[number]);

  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setAdvanced(false), []);
  useDismissible(row && advanced, closeMenu, menuRef);

  useEffect(() => {
    if ((state !== initialState && state.ok) || (quickState !== initialState && quickState.ok)) router.refresh();
  }, [state, quickState, router]);

  if (row) {
    const idle = current === "pending" ? "Awaiting payment" : current === "delivered" ? "Completed" : "Closed";
    return (
      <div ref={menuRef} className="relative">
        <div className="flex items-center gap-1.5">
          {next ? (
            <form action={quickAction}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="status" value={next} />
              <button type="submit" className={cn(compactButtonClass, "whitespace-nowrap")}>
                {stepMeta(next).action}
              </button>
            </form>
          ) : (
            <span className="whitespace-nowrap text-xs text-neutral-500">{idle}</span>
          )}
          <button
            type="button"
            aria-label={current === "pending" ? "Mark paid manually" : "Change status"}
            aria-expanded={advanced}
            title={current === "pending" ? "Mark paid manually" : "Change status"}
            onClick={() => setAdvanced((v) => !v)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900"
          >
            <Ellipsis className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        {advanced ? (
          <div className="absolute right-0 top-full z-30 mt-1.5 w-max max-w-[19rem] rounded-xl border border-neutral-200 bg-white p-3 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.35)]">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
              {current === "pending" ? "Mark paid manually" : "Change status"}
            </p>
            <StatusSelectForm
              orderId={orderId}
              status={status}
              showRestock={showRestock}
              action={(formData) => {
                setAdvanced(false);
                action(formData);
              }}
            />
          </div>
        ) : null}
        {feedback.message && !feedback.ok ? (
          <div className="mt-1.5">
            <FormStatus state={feedback} />
          </div>
        ) : null}
      </div>
    );
  }

  if (compact) {
    const doneIndex = flowIndex + 1;
    return (
      <div className="space-y-2">
        {current === "cancelled" ? (
          <p className="text-xs font-medium text-rose-700">Cancelled · order closed</p>
        ) : current === "pending" ? (
          <p className="text-xs font-medium text-amber-800">Awaiting payment · fulfillment unlocks after payment</p>
        ) : (
          <div className="flex items-center gap-1" aria-label={`Fulfillment: ${statusLabel(current)}`}>
            {FLOW.map((step, index) => (
              <div key={step} className="min-w-0 flex-1">
                <div
                  className={cn(
                    "h-1.5 rounded-full",
                    index < doneIndex ? "bg-emerald-500" : index === doneIndex ? "bg-[#c9a227]" : "bg-neutral-200",
                  )}
                />
                <p
                  className={cn(
                    "mt-1 truncate text-[10px] font-semibold",
                    index < doneIndex ? "text-emerald-700" : index === doneIndex ? "text-[#8f7320]" : "text-neutral-400",
                  )}
                >
                  {stepMeta(step).short}
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {next ? (
            <form action={quickAction}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="status" value={next} />
              <button type="submit" className={cn(compactButtonClass, "inline-flex items-center gap-1.5")}>
                {stepMeta(next).action}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </form>
          ) : null}
          <button
            type="button"
            onClick={() => setAdvanced((v) => !v)}
            className="text-[11px] font-medium text-neutral-500 underline-offset-2 hover:text-neutral-800 hover:underline"
          >
            {advanced ? "Hide" : current === "pending" ? "Mark paid manually…" : "Change status…"}
          </button>
        </div>
        {advanced ? <StatusSelectForm orderId={orderId} status={status} showRestock={showRestock} action={action} /> : null}
        <FormStatus state={feedback} />
      </div>
    );
  }

  if (current === "delivered") {
    const stamps = [
      { label: "Paid", at: paidAt },
      { label: "Packed", at: packedAt },
      { label: "Shipped", at: shippedAt },
      { label: "Delivered", at: deliveredAt },
    ].filter((row) => row.at);

    return (
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
          <div className="flex items-start gap-3 px-4 py-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white shadow-sm">
              <PackageCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-emerald-950">Order completed</p>
              <p className="mt-0.5 text-sm text-emerald-800/90">Delivered to the customer. No more fulfillment steps.</p>
            </div>
          </div>
          {stamps.length ? (
            <div className="grid grid-cols-2 gap-px border-t border-emerald-100 bg-emerald-100/60 sm:grid-cols-4">
              {stamps.map((row) => (
                <div key={row.label} className="bg-white/90 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700/80">{row.label}</p>
                  <p className="mt-0.5 text-xs font-medium text-neutral-800">{formatShort(row.at)}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {FLOW.map((step) => (
            <li key={step} className="rounded-lg border border-emerald-200 bg-emerald-50 px-1.5 py-2 text-center">
              <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
                <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" />
                {stepMeta(step).short}
              </p>
            </li>
          ))}
        </ol>

        <FormStatus state={feedback} />

        <details className="group rounded-xl border border-neutral-200 bg-[#fafafa] px-3 py-2">
          <summary className="cursor-pointer list-none text-[11px] font-medium text-neutral-500 marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Need to change status?</span>
            <span className="hidden group-open:inline">Hide status tools</span>
          </summary>
          <div className="mt-2">
            <StatusSelectForm orderId={orderId} status={status} showRestock={false} action={action} />
          </div>
        </details>
      </div>
    );
  }

  if (current === "cancelled") {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5">
          <p className="text-sm font-semibold text-rose-950">Cancelled</p>
          <p className="mt-0.5 text-xs text-rose-800/90">This order is closed.</p>
        </div>
        <FormStatus state={feedback} />
        <StatusSelectForm orderId={orderId} status={status} showRestock={showRestock} action={action} />
      </div>
    );
  }

  if (current === "pending") {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <p className="text-sm font-semibold text-amber-950">Awaiting payment</p>
          <p className="mt-0.5 text-xs text-amber-900/90">Fulfillment unlocks after payment is confirmed.</p>
        </div>
        <FormStatus state={feedback} />
        <button type="button" onClick={() => setAdvanced((v) => !v)} className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800">
          {advanced ? "Hide status tools" : "Mark paid manually…"}
        </button>
        {advanced ? <StatusSelectForm orderId={orderId} status={status} showRestock={showRestock} action={action} /> : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {FLOW.map((step, index) => {
          const active = step === current;
          const past = flowIndex > index;
          return (
            <li
              key={step}
              className={cn(
                "rounded-lg border px-1.5 py-2 text-center",
                past
                  ? "border-emerald-200 bg-emerald-50"
                  : active
                    ? "border-[#e4c65a]/70 bg-[#fffbeb] ring-1 ring-[#e4c65a]/25"
                    : "border-neutral-200 bg-neutral-50",
              )}
            >
              <p
                className={cn(
                  "inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em]",
                  past ? "text-emerald-700" : active ? "text-[#8f7320]" : "text-neutral-400",
                )}
              >
                {past ? <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" /> : `${index + 1}. `}
                {stepMeta(step).short}
              </p>
            </li>
          );
        })}
      </ol>

      {next ? (
        <form action={quickAction} className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value={next} />
          <button type="submit" className={compactButtonClass}>
            {stepMeta(next).action}
          </button>
          <p className="text-[11px] leading-5 text-neutral-500">
            {next === "packing"
              ? "Next: pack the puzzle for dispatch."
              : next === "shipped"
                ? "Adds a tracking code if empty."
                : "Closes the order as completed."}
          </p>
        </form>
      ) : null}

      <FormStatus state={feedback} />

      <details className="group rounded-xl border border-neutral-200 bg-[#fafafa] px-3 py-2">
        <summary className="cursor-pointer list-none text-[11px] font-medium text-neutral-500 [&::-webkit-details-marker]:hidden">
          Advanced status…
        </summary>
        <div className="mt-2">
          <StatusSelectForm orderId={orderId} status={status} showRestock={showRestock} action={action} />
        </div>
      </details>
    </div>
  );
}

function formatShort(value?: Date | string | null) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function StatusSelectForm({
  orderId,
  status,
  showRestock,
  action,
}: {
  orderId: string;
  status: string;
  showRestock?: boolean;
  action: (payload: FormData) => void;
}) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <select key={status} name="status" defaultValue={status} className={`${fieldClass} w-auto py-1.5 text-xs`}>
        {ORDER_STATUSES.map((value) => (
          <option key={value} value={value}>
            {value === "delivered" ? "Delivered · Completed" : statusLabel(value)}
          </option>
        ))}
      </select>
      {showRestock ? (
        <label className="flex items-center gap-1.5 text-xs text-neutral-600">
          <input type="hidden" name="restock" value="false" />
          <input type="checkbox" name="restock" value="true" defaultChecked className="accent-[#c9a227]" />
          Restock on cancel
        </label>
      ) : null}
      <button type="submit" className={compactGhostButtonClass}>
        Update
      </button>
    </form>
  );
}
