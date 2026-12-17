"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ReportRange } from "@/lib/admin-reports";
import { cn } from "@/lib/utils";

const presets: Array<{ id: ReportRange; label: string }> = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "year", label: "Year" },
  { id: "all", label: "All" },
  { id: "custom", label: "Custom" },
];

export function ReportsFilters({
  range,
  from,
  to,
  tab,
  page,
  variant = "light",
}: {
  range: ReportRange;
  from?: string;
  to?: string;
  tab: string;
  page?: number;
  variant?: "light" | "dark";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [customFrom, setCustomFrom] = useState(from || "");
  const [customTo, setCustomTo] = useState(to || "");
  const [showCustom, setShowCustom] = useState(range === "custom");
  const dark = variant === "dark";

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
      <div className="-mx-0.5 flex max-w-full gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60",
                dark
                  ? active
                    ? "bg-[#e8d48a] text-[#1c1f26]"
                    : "border border-white/15 bg-white/5 text-white/70 hover:border-white/30 hover:text-white"
                  : active
                    ? "bg-[#1c1f26] text-[#e8d48a] shadow-sm"
                    : "border border-neutral-200 bg-[#fafafa] text-neutral-600 hover:border-neutral-400 hover:bg-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {showCustom || range === "custom" ? (
        <form
          className={cn(
            "flex flex-wrap items-end gap-2 rounded-xl border p-3",
            dark ? "border-white/10 bg-white/5" : "border-neutral-200 bg-white",
          )}
          onSubmit={(event) => {
            event.preventDefault();
            go({ range: "custom", from: customFrom, to: customTo });
          }}
        >
          <label className={cn("grid gap-1 text-xs font-medium", dark ? "text-white/60" : "text-neutral-600")}>
            From
            <input
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
              className={cn(
                "rounded-xl border px-3 py-2 text-sm",
                dark ? "border-white/15 bg-[#16181e] text-white" : "border-neutral-200 text-neutral-900",
              )}
            />
          </label>
          <label className={cn("grid gap-1 text-xs font-medium", dark ? "text-white/60" : "text-neutral-600")}>
            To
            <input
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              className={cn(
                "rounded-xl border px-3 py-2 text-sm",
                dark ? "border-white/15 bg-[#16181e] text-white" : "border-neutral-200 text-neutral-900",
              )}
            />
          </label>
          <button type="submit" className="rounded-full bg-[#e8d48a] px-4 py-2 text-xs font-bold text-[#1c1f26]">
            Apply range
          </button>
        </form>
      ) : null}
      {pending ? <p className={cn("text-xs", dark ? "text-white/40" : "text-neutral-400")}>Updating reports…</p> : null}
    </div>
  );
}
