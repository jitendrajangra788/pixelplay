"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { initialState, type ActionState } from "@/lib/action-state";
import { bulkUpdateOrderStatus } from "@/lib/actions/orders-admin";
import { cn } from "@/lib/utils";

export const BULK_FORM_ID = "bulk-orders";
const BULK_CLEARED = "a3:bulk-orders-cleared";

function checkboxes() {
  return [...document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${BULK_FORM_ID}"]`)];
}

export function OrderSelectBox({ id, label }: { id: string; label: string }) {
  return (
    <label className="-m-1.5 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-neutral-100">
      <input
        type="checkbox"
        name="ids"
        value={id}
        form={BULK_FORM_ID}
        aria-label={`Select order ${label}`}
        className="h-4 w-4 cursor-pointer accent-[#c9a227]"
      />
    </label>
  );
}

export function OrdersSelectAll() {
  const [mode, setMode] = useState<"none" | "some" | "all">("none");
  const ref = useCallback(
    (node: HTMLInputElement | null) => {
      if (node) node.indeterminate = mode === "some";
    },
    [mode],
  );

  useEffect(() => {
    const read = () => {
      const boxes = checkboxes();
      const checked = boxes.filter((box) => box.checked).length;
      setMode(!checked ? "none" : checked === boxes.length ? "all" : "some");
    };
    const onChange = (event: Event) => {
      if ((event.target as HTMLElement | null)?.getAttribute("form") === BULK_FORM_ID) read();
    };
    document.addEventListener("change", onChange);
    document.addEventListener(BULK_CLEARED, read);
    return () => {
      document.removeEventListener("change", onChange);
      document.removeEventListener(BULK_CLEARED, read);
    };
  }, []);

  return (
    <label className="-m-1.5 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-neutral-100">
      <input
        ref={ref}
        type="checkbox"
        checked={mode === "all"}
        aria-label="Select all orders on this page"
        onChange={() => {
          const boxes = checkboxes();
          const next = mode !== "all";
          boxes.forEach((box) => (box.checked = next));
          boxes[0]?.dispatchEvent(new Event("change", { bubbles: true }));
        }}
        className="h-4 w-4 cursor-pointer accent-[#c9a227]"
      />
    </label>
  );
}
export function OrdersBulkBar({ toolbar = true }: { toolbar?: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [notify, setNotify] = useState(true);
  const [state, action, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await bulkUpdateOrderStatus(prev, formData);
    checkboxes().forEach((box) => (box.checked = false));
    document.dispatchEvent(new Event(BULK_CLEARED));
    setSelected([]);
    return result;
  }, initialState);

  const sync = useCallback(() => setSelected(checkboxes().filter((box) => box.checked).map((box) => box.value)), []);

  useEffect(() => {
    const onChange = (event: Event) => {
      const target = event.target as HTMLInputElement | null;
      if (target?.getAttribute("form") === BULK_FORM_ID) sync();
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, [sync]);

  function toggleAll() {
    const boxes = checkboxes();
    const next = !boxes.every((box) => box.checked);
    boxes.forEach((box) => (box.checked = next));
    boxes[0]?.dispatchEvent(new Event("change", { bubbles: true }));
    sync();
  }

  const count = selected.length;
  const ids = selected.join(",");

  return (
    <>
      <form id={BULK_FORM_ID} action={action} />
      {state.message ? (
        <p
          role="status"
          className={cn(
            "mb-3 rounded-xl border px-4 py-2.5 text-sm",
            state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700",
          )}
        >
          {state.message}
        </p>
      ) : null}
      {toolbar ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <button type="button" onClick={toggleAll} className="text-xs font-semibold text-[#8f7320] hover:underline">
            Select all on page
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- CSV download route, not a page */}
          <a href="/api/admin/orders/export" className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 hover:underline">
            Export all CSV
          </a>
        </div>
      ) : null}
      {count ? (
        <div className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#1c1f26] px-3 py-2.5 text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] sm:inset-x-6 lg:left-[calc(248px+1.5rem)]">
          <span className="mr-auto text-sm font-semibold tabular-nums">
            {count} selected
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-white/70" title="Email / WhatsApp customers about the change">
            <input
              type="checkbox"
              checked={notify}
              onChange={(event) => setNotify(event.target.checked)}
              className="accent-[#c9a227]"
            />
            Notify
          </label>
          <input type="hidden" name="notify" value={notify ? "on" : "off"} form={BULK_FORM_ID} />
          {[
            { status: "packing", label: "Packing" },
            { status: "shipped", label: "Shipped" },
            { status: "delivered", label: "Delivered" },
          ].map((item) => (
            <button
              key={item.status}
              type="submit"
              form={BULK_FORM_ID}
              name="status"
              value={item.status}
              disabled={pending}
              className="rounded-full bg-[linear-gradient(180deg,#e8d48a_0%,#c9a227_100%)] px-3 py-1.5 text-xs font-semibold text-[#1c1f26] disabled:opacity-60"
            >
              {item.label}
            </button>
          ))}
          <a
            href={`/admin/orders/slips?ids=${ids}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            Slips
          </a>
          <a
            href={`/api/admin/orders/export?ids=${ids}`}
            className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            CSV
          </a>
        </div>
      ) : null}
    </>
  );
}
