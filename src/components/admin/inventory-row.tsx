"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { CheckField, SubmitButton, TextField } from "@/components/admin/fields";
import { adjustInventory } from "@/lib/actions/inventory";
import { stockLabel } from "@/lib/inventory";

export function InventoryRow({
  puzzle,
}: {
  puzzle: {
    id: string;
    name: string;
    sku: string;
    trackInventory: boolean;
    stockQty: number;
    lowStockAt: number;
    allowBackorder: boolean;
  };
}) {
  const [state, formAction] = useActionState(adjustInventory, initialState);

  return (
    <tr className="border-b border-white/10 align-top">
      <td className="px-4 py-3">
        <p className="font-medium text-white">{puzzle.name}</p>
        <p className="mt-1 text-xs text-muted">{puzzle.sku || "No SKU"} · {stockLabel(puzzle)}</p>
        {state.message ? (
          <p className={`mt-2 max-w-xs text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p>
        ) : null}
      </td>
      <td className="px-4 py-3" colSpan={3}>
        <form action={formAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <input type="hidden" name="id" value={puzzle.id} />
          <TextField label="Stock" name="stockQty" type="number" min={0} defaultValue={puzzle.stockQty} error={state.fieldErrors?.stockQty} />
          <TextField label="Low at" name="lowStockAt" type="number" min={0} defaultValue={puzzle.lowStockAt} error={state.fieldErrors?.lowStockAt} />
          <div className="grid gap-2">
            <CheckField label="Track" name="trackInventory" defaultChecked={puzzle.trackInventory} />
            <CheckField label="Backorder" name="allowBackorder" defaultChecked={puzzle.allowBackorder} />
            <SubmitButton>Save</SubmitButton>
          </div>
        </form>
      </td>
    </tr>
  );
}
