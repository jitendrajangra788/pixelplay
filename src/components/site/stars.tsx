export function Stars({ value, count, compact = false }: { value: number; count?: number; compact?: boolean }) {
  const rounded = Math.round(value);
  if (!compact && !count) {
    return <p className="text-sm text-[#6b7694]">Be the first to review this puzzle</p>;
  }
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="tracking-tight text-amber-500" aria-label={`${value} out of 5`}>
        {Array.from({ length: 5 }, (_, index) => (index < rounded ? "★" : "☆")).join("")}
      </span>
      {compact ? null : (
        <span className="text-[#6b7694]">
          {`${value.toFixed(1)} · ${count} ${count === 1 ? "rating" : "ratings"}`}
        </span>
      )}
    </p>
  );
}
