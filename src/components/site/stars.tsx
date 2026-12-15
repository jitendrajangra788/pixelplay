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
  if (!compact && !count) {
    return <p className="text-sm text-[#9a9080]">Be the first to review this puzzle</p>;
  }
  return (
    <p className={cn("flex flex-wrap items-center gap-1.5 text-sm", compact && "gap-1")}>
      <span className="tracking-tight text-[#ffa41c]" aria-label={`${value} out of 5`}>
        {Array.from({ length: 5 }, (_, index) => (index < rounded ? "★" : "☆")).join("")}
      </span>
      {compact ? (
        count ? (
          <span className="text-xs text-[#9a9080]">{value.toFixed(1)}</span>
        ) : null
      ) : (
        <span className="text-[#c9a227]">
          {value.toFixed(1)}
          {count != null ? (
            <span className="text-[#9a9080]">
              {" "}
              · {count} {count === 1 ? "rating" : "ratings"}
            </span>
          ) : null}
        </span>
      )}
    </p>
  );
}
