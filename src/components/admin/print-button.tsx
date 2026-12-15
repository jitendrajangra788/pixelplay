"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full border border-[#c9a227]/60 bg-[#c9a227]/15 px-3.5 py-1.5 text-[11px] font-semibold text-[#e8d48a] hover:bg-[#c9a227]/25 print:hidden"
    >
      {label}
    </button>
  );
}
