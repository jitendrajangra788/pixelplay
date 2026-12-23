import { cn, discountPercent, moneyParts } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

const sizeClass: Record<Size, { symbol: string; amount: string; row: string }> = {
  sm: { symbol: "text-sm", amount: "text-lg font-bold", row: "gap-0.5" },
  md: { symbol: "text-base", amount: "text-2xl font-bold sm:text-[1.65rem]", row: "gap-1" },
  lg: { symbol: "text-lg sm:text-xl", amount: "text-3xl font-bold sm:text-[2.35rem]", row: "gap-1" },
};

/** Amazon.in-style price: ₹ raised + bold amount, optional M.R.P. and % off */
export function PriceDisplay({
  cents,
  compareAtCents = 0,
  size = "md",
  className = "",
  showSave = true,
}: {
  cents: number;
  compareAtCents?: number;
  size?: Size;
  className?: string;
  showSave?: boolean;
}) {
  const { symbol, amount } = moneyParts(cents);
  const styles = sizeClass[size];
  const hasDeal = compareAtCents > cents;
  const off = hasDeal ? discountPercent(cents, compareAtCents) : 0;
  const mrp = hasDeal ? moneyParts(compareAtCents) : null;
  const saved = hasDeal ? moneyParts(compareAtCents - cents) : null;

  return (
    <div className={cn("min-w-0 font-sans", className)}>
      <div className={cn("flex flex-wrap items-baseline", styles.row)}>
        <span className={cn("font-semibold text-[#f3eee4]", styles.symbol)}>{symbol}</span>
        <span className={cn("tabular-nums tracking-tight text-[#f3eee4]", styles.amount)}>{amount}</span>
        {off > 0 ? (
          <span className="ml-2.5 self-center rounded-full bg-[#e8a54b]/15 px-2 py-0.5 text-xs font-semibold text-[#e8a54b]">-{off}%</span>
        ) : null}
      </div>
      {mrp ? (
        <p className="mt-1.5 text-sm text-[#9a9080]">
          M.R.P.:{" "}
          <span className="line-through decoration-[#9a9080]/80">
            {mrp.symbol}
            {mrp.amount}
          </span>
        </p>
      ) : null}
      {showSave && saved && off > 0 ? (
        <p className="mt-0.5 text-sm font-medium text-emerald-400/90">
          You save: {saved.symbol}
          {saved.amount} ({off}%)
        </p>
      ) : null}
    </div>
  );
}

export function PriceInline({ cents, className = "" }: { cents: number; className?: string }) {
  const { symbol, amount } = moneyParts(cents);
  return (
    <span className={cn("inline-flex items-baseline gap-0.5 font-sans tabular-nums tracking-tight", className)}>
      <span className="text-[0.85em] font-semibold">{symbol}</span>
      <span className="font-bold">{amount}</span>
    </span>
  );
}
