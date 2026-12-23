import { cn } from "@/lib/utils";

export function Stars({
  value,
  count,
  compact = false,
}: {
  value: number;
  count?: number;
  compact?: boolean;
}) {
  const rounded = Math.round(value);
  if (!count || !value) {
    return <p className={cn("text-[#9a9080]", compact ? "text-xs" : "text-sm")}>No reviews yet</p>;
  }
  return (
    <p className={cn("flex flex-wrap items-center gap-1.5 text-sm", compact && "gap-1")}>
      <span className="tracking-tight text-[#ffa41c]" aria-label={`${value} out of 5`}>
        {Array.from({ length: 5 }, (_, index) => (index < rounded ? "★" : "☆")).join("")}
      </span>
      {compact ? (
        <span className="text-xs text-[#9a9080]">{value.toFixed(1)}</span>
      ) : (
        <span className="text-[#c9a227]">
          {value.toFixed(1)}
          <span className="text-[#9a9080]">
            {" "}
            · {count} {count === 1 ? "rating" : "ratings"}
          </span>
        </span>
      )}
    </p>
  );
}
