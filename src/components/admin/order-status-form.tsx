"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/admin/fields";
import { initialState } from "@/lib/action-state";
import { updateOrderStatus } from "@/lib/actions/orders-admin";
import { ORDER_STATUSES, normalizeStatus, statusLabel } from "@/lib/order-tracking";
import { compactButtonClass, compactGhostButtonClass, fieldClass } from "@/lib/styles";

function nextFulfillmentStep(status: string) {
  const current = normalizeStatus(status);
  if (current === "paid") return "packing" as const;
  if (current === "packing") return "shipped" as const;
  if (current === "shipped") return "delivered" as const;
  return null;
}

export function OrderStatusForm({
  orderId,
  status,
  showRestock = false,
}: {
  orderId: string;
  status: string;
  showRestock?: boolean;
}) {
  const [state, action] = useActionState(updateOrderStatus, initialState);
  const [quickState, quickAction] = useActionState(updateOrderStatus, initialState);
  const next = nextFulfillmentStep(status);
  const feedback = state.message ? state : quickState;

  return (
    <div className="mt-2 space-y-2">
      {next ? (
        <form action={quickAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value={next} />
          <button type="submit" className={compactButtonClass}>
            {next === "packing" ? "Start packing" : next === "shipped" ? "Mark shipped" : "Mark delivered"}
          </button>
          {next === "shipped" ? (
            <span className="text-[11px] text-neutral-500">Adds a tracking code if empty — set carrier on order detail.</span>
          ) : null}
        </form>
      ) : null}

      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="orderId" value={orderId} />
        <select name="status" defaultValue={status} className={`${fieldClass} w-auto py-1.5 text-xs`}>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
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

      <FormStatus state={feedback} />
    </div>
  );
}
