"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ReportRange } from "@/lib/admin-reports";

const presets: Array<{ id: ReportRange; label: string }> = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "year", label: "This Year" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom" },
];

export function ReportsFilters({
  range,
  from,
  to,
  tab,
  page,
}: {
  range: ReportRange;
  from?: string;
  to?: string;
  tab: string;
  page?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [customFrom, setCustomFrom] = useState(from || "");
  const [customTo, setCustomTo] = useState(to || "");
  const [showCustom, setShowCustom] = useState(range === "custom");

  function go(next: { range?: ReportRange; from?: string; to?: string; tab?: string }) {
    const sp = new URLSearchParams();
    const nextRange = next.range ?? range;
    const nextTab = next.tab ?? tab;
    if (nextRange !== "30d") sp.set("range", nextRange);
    if (nextTab !== "overview") sp.set("tab", nextTab);
    if (nextRange === "custom") {
      const nextFrom = next.from ?? customFrom;
      const nextTo = next.to ?? customTo;
      if (nextFrom) sp.set("from", nextFrom);
      if (nextTo) sp.set("to", nextTo);
    }
    if (page && page > 1 && !next.range && !next.tab) sp.set("page", String(page));
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/admin/reports?${qs}` : "/admin/reports");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((item) => {
          const active = range === item.id || (item.id === "custom" && showCustom && range === "custom");
          return (
            <button
              key={item.id}
              type="button"
              disabled={pending}
              onClick={() => {
                if (item.id === "custom") {
                  setShowCustom(true);
                  go({ range: "custom" });
                  return;
                }
                setShowCustom(false);
                go({ range: item.id });
              }}
              className={
                active
                  ? "rounded-full bg-[#1c1f26] px-3.5 py-2 text-xs font-semibold text-[#e4c65a]"
                  : "rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-600 hover:border-neutral-400"
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {showCustom || range === "custom" ? (
        <form
          className="flex flex-wrap items-end gap-2 rounded-2xl border border-neutral-200 bg-white p-3"
          onSubmit={(event) => {
            event.preventDefault();
            go({ range: "custom", from: customFrom, to: customTo });
          }}
        >
          <label className="grid gap-1 text-xs font-medium text-neutral-600">
            From
            <input
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
              className="rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-900"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-neutral-600">
            To
            <input
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              className="rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-900"
            />
          </label>
          <button type="submit" className="rounded-xl bg-[#c9a227] px-4 py-2 text-sm font-semibold text-[#1c1f26]">
            Apply range
          </button>
        </form>
      ) : null}
      {pending ? <p className="text-xs text-neutral-400">Updating reports…</p> : null}
    </div>
  );
}
