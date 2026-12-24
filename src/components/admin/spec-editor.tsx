"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Trash2 } from "lucide-react";
import { FieldError } from "@/components/admin/fields";
import { SPEC_PRESETS, parseSpecs, serializeSpecs, type SpecRow } from "@/lib/specs";
import { fieldClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const NEW_PRODUCT_ROWS: SpecRow[] = [
  { label: "Puzzle type", value: "" },
  { label: "Number of pieces", value: "" },
  { label: "Material", value: "" },
  { label: "Age range", value: "" },
];

function initialRows(text: string | undefined, isNew: boolean): SpecRow[] {
  if (!text?.trim()) return isNew ? NEW_PRODUCT_ROWS : [];
  const { rows, notes } = parseSpecs(text);
  return [...rows, ...notes.map((value) => ({ label: "", value }))];
}

export function SpecEditor({
  defaultValue,
  isNew,
  error,
  onCountChange,
}: {
  defaultValue?: string;
  isNew: boolean;
  error?: string;
  onCountChange?: (count: number) => void;
}) {
  const [rows, setRows] = useState<SpecRow[]>(() => initialRows(defaultValue, isNew));
  const used = new Set(rows.map((row) => row.label.trim().toLowerCase()));
  const filled = rows.filter((row) => row.value.trim()).length;

  useEffect(() => {
    onCountChange?.(filled);
  }, [filled, onCountChange]);

  function update(index: number, patch: Partial<SpecRow>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function move(index: number, delta: number) {
    setRows((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div className="grid gap-2">
      <input type="hidden" name="specsText" value={serializeSpecs(rows)} />

      {rows.length ? (
        <div className="overflow-hidden rounded-lg border border-neutral-200">
          <div className="hidden grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] gap-2 border-b border-neutral-200 bg-[#faf9f6] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500 sm:grid">
            <span>Label</span>
            <span>Value</span>
            <span className="w-[4.5rem]" />
          </div>
          <ul className="divide-y divide-neutral-100">
            {rows.map((row, index) => (
              <li key={index} className="grid gap-1.5 px-2.5 py-2 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-2">
                <input
                  aria-label="Spec label"
                  value={row.label}
                  onChange={(event) => update(index, { label: event.target.value })}
                  placeholder="e.g. Puzzle type"
                  maxLength={40}
                  className={cn(fieldClass, "py-1.5 font-semibold")}
                />
                <input
                  aria-label={row.label ? `${row.label} value` : "Spec value"}
                  value={row.value}
                  onChange={(event) => update(index, { value: event.target.value })}
                  placeholder="e.g. Maze"
                  maxLength={200}
                  className={cn(fieldClass, "py-1.5")}
                />
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="grid h-7 w-7 place-items-center rounded-md border border-neutral-200 text-xs text-neutral-500 hover:border-[#c9a227] disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                    className="grid h-7 w-7 place-items-center rounded-md border border-neutral-200 text-xs text-neutral-500 hover:border-rose-300 hover:text-rose-600"
                    aria-label={`Remove ${row.label || "row"}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-neutral-300 px-3 py-3 text-center text-xs text-neutral-500">
          No specifications yet. Add the details buyers look for, like puzzle type and number of pieces.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setRows((current) => [...current, { label: "", value: "" }])}
          className="inline-flex min-h-8 items-center rounded-full border border-[#c9a227]/50 bg-[#fffbeb] px-3 text-[11px] font-semibold text-[#8f7320] hover:bg-[#fff4cc]"
        >
          + Add row
        </button>
        {SPEC_PRESETS.filter((label) => !used.has(label.toLowerCase())).map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => setRows((current) => [...current, { label, value: "" }])}
            className="inline-flex min-h-8 items-center rounded-full border border-neutral-200 bg-white px-2.5 text-[11px] font-medium text-neutral-600 hover:border-[#c9a227] hover:text-[#8f7320]"
          >
            + {label}
          </button>
        ))}
      </div>
      <FieldError message={error} />
    </div>
  );
}
