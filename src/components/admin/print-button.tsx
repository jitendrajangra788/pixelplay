"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="mt-3 rounded-full border border-neutral-300 px-4 py-1.5 text-xs font-semibold print:hidden"
    >
      {label}
    </button>
  );
}
