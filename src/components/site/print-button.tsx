"use client";

import { storeButtonClass } from "@/lib/styles";

export function PrintButton({ label = "Print / Save as PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={storeButtonClass}>
      {label}
    </button>
  );
}
