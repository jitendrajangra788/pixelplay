export function PremiumBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-black px-2.5 py-1 text-[11px] font-medium text-[#fff] ${className}`}
    >
      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor" aria-hidden="true">
        <path d="M6 1.2 10.2 6 6 10.8 1.8 6 6 1.2Z" />
      </svg>
      Premium Quality
    </span>
  );
}
