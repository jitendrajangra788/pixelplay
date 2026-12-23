"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { initialState } from "@/lib/action-state";
import { adjustInventory } from "@/lib/actions/inventory";
import { stockFillRatio, stockLabel, stockStatus, stockStatusMeta } from "@/lib/inventory";
import { compactButtonClass, compactGhostButtonClass, fieldClass } from "@/lib/styles";
import { cn, isUploadedMedia } from "@/lib/utils";

export function InventoryRow({
  puzzle,
}: {
  puzzle: {
    id: string;
    name: string;
    sku: string;
    priceCents: number;
    soldLast30: number;
    trackInventory: boolean;
    stockQty: number;
    lowStockAt: number;
    allowBackorder: boolean;
    published: boolean;
    categoryName: string;
    imageUrl: string | null;
  };
}) {
  const [state, formAction] = useActionState(adjustInventory, initialState);
  const [stockQty, setStockQty] = useState(String(puzzle.stockQty));
  const [lowStockAt, setLowStockAt] = useState(String(puzzle.lowStockAt));
  const [price, setPrice] = useState(String(puzzle.priceCents / 100));
  const [trackInventory, setTrackInventory] = useState(puzzle.trackInventory);
  const [allowBackorder, setAllowBackorder] = useState(puzzle.allowBackorder);

  const live = {
    trackInventory,
    stockQty: Number(stockQty) || 0,
    allowBackorder,
    lowStockAt: Number(lowStockAt) || 0,
  };
  const status = stockStatus(live);
  const meta = stockStatusMeta(status);
  const fill = stockFillRatio(live);
  const perDay = puzzle.soldLast30 / 30;
  const daysLeft = trackInventory && perDay > 0 ? Math.floor(live.stockQty / perDay) : null;
  const dirty =
    Math.round(Number(price) * 100) !== puzzle.priceCents ||
    Number(stockQty) !== puzzle.stockQty ||
    Number(lowStockAt) !== puzzle.lowStockAt ||
    trackInventory !== puzzle.trackInventory ||
    allowBackorder !== puzzle.allowBackorder;

  function bump(delta: number) {
    setStockQty(String(Math.max(0, (Number(stockQty) || 0) + delta)));
    if (!trackInventory) setTrackInventory(true);
  }

  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 gap-3">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 sm:h-20 sm:w-20">
            {puzzle.imageUrl ? (
              <Image src={puzzle.imageUrl} alt={puzzle.name} fill sizes="80px" className="object-cover" unoptimized={isUploadedMedia(puzzle.imageUrl)} />
            ) : (
              <div className="grid h-full place-items-center text-[10px] font-medium uppercase tracking-wide text-neutral-400">No image</div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-neutral-950">{puzzle.name}</h3>
              <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", meta.className)}>
                {meta.label}
              </span>
              {!puzzle.published ? (
                <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                  Draft
                </span>
        ) : null}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {puzzle.categoryName}
              {" · "}
              {puzzle.sku ? <span className="font-mono text-neutral-700">{puzzle.sku}</span> : "No SKU"}
              {" · "}
              {stockLabel(live)}
            </p>
            {fill != null ? (
              <div className="mt-3 max-w-xs">
                <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      status === "out" ? "bg-rose-500" : status === "low" || status === "backorder" ? "bg-amber-500" : "bg-emerald-500",
                    )}
                    style={{ width: `${Math.max(fill * 100, status === "out" ? 4 : 8)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Threshold {live.lowStockAt || 5}
                  {allowBackorder ? " · backorders on" : ""}
                  {" · "}
                  {puzzle.soldLast30} sold / 30d
                </p>
                {daysLeft != null ? (
                  <p
                    className={cn(
                      "mt-0.5 text-[11px] font-semibold",
                      daysLeft <= 7 ? "text-rose-600" : daysLeft <= 21 ? "text-amber-700" : "text-emerald-700",
                    )}
                  >
                    ≈ {daysLeft} day{daysLeft === 1 ? "" : "s"} of stock left
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-neutral-400">Enable tracking to manage stock levels.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/admin/puzzles/${puzzle.id}/edit`} className={compactGhostButtonClass}>
                Edit product
              </Link>
              {[1, 5, 10].map((n) => (
                <button key={`plus-${n}`} type="button" onClick={() => bump(n)} className={compactGhostButtonClass}>
                  +{n}
                </button>
              ))}
              <button type="button" onClick={() => bump(-1)} className={compactGhostButtonClass}>
                -1
              </button>
            </div>
          </div>
        </div>

        <form action={formAction} className="w-full shrink-0 rounded-xl border border-neutral-100 bg-neutral-50/80 p-3 sm:p-4 lg:w-[22rem]">
          <input type="hidden" name="id" value={puzzle.id} />
          <input type="hidden" name="trackInventory" value={trackInventory ? "true" : "false"} />
          <input type="hidden" name="allowBackorder" value={allowBackorder ? "true" : "false"} />

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Price ₹</span>
              <input
                name="price"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={fieldClass}
              />
              {state.fieldErrors?.price ? <span className="mt-1 block text-xs text-rose-600">{state.fieldErrors.price}</span> : null}
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Stock qty</span>
              <input
                name="stockQty"
                type="number"
                min={0}
                value={stockQty}
                onChange={(event) => setStockQty(event.target.value)}
                className={fieldClass}
              />
              {state.fieldErrors?.stockQty ? <span className="mt-1 block text-xs text-rose-600">{state.fieldErrors.stockQty}</span> : null}
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Low at</span>
              <input
                name="lowStockAt"
                type="number"
                min={0}
                value={lowStockAt}
                onChange={(event) => setLowStockAt(event.target.value)}
                className={fieldClass}
              />
              {state.fieldErrors?.lowStockAt ? <span className="mt-1 block text-xs text-rose-600">{state.fieldErrors.lowStockAt}</span> : null}
            </label>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <ToggleChip active={trackInventory} onClick={() => setTrackInventory((value) => !value)} label="Track stock" />
            <ToggleChip active={allowBackorder} onClick={() => setAllowBackorder((value) => !value)} label="Allow backorder" />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SaveInventoryButton dirty={dirty} />
            {dirty ? <span className="text-[11px] font-medium text-amber-700">Unsaved</span> : null}
            {state.message ? (
              <span className={cn("text-xs", state.ok ? "text-emerald-700" : "text-rose-600")}>{state.message}</span>
            ) : null}
          </div>
        </form>
      </div>
    </article>
  );
}

function SaveInventoryButton({ dirty }: { dirty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={compactButtonClass} disabled={pending || !dirty}>
      {pending ? "Saving…" : "Save changes"}
    </button>
  );
}

function ToggleChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
        active
          ? "border-[#c9a227] bg-[#c9a227]/15 text-[#8f7320]"
          : "border-neutral-300 bg-white text-neutral-600 hover:border-neutral-400",
      )}
    >
      {label}
    </button>
  );
}
