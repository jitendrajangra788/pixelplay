"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateOrderStatus } from "@/lib/actions/orders-admin";
import { ORDER_STATUSES } from "@/lib/order-tracking";
import { buttonClass, fieldClass } from "@/lib/styles";

export function OrderStatusForm({ orderId, status }: { orderId: string; status: string }) {
  const [state, action] = useActionState(updateOrderStatus, initialState);

  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <select name="status" defaultValue={status} className={`${fieldClass} w-auto py-1.5 text-xs`}>
        {ORDER_STATUSES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
      <button className={`${buttonClass} px-3 py-1.5 text-xs`}>Update</button>
      {state.message ? <span className={`text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
