export function SalesChart({
  points,
  mode = "revenue",
  showCompare = false,
}: {
  points: Array<{ day: string; totalCents: number; orders?: number; compareCents?: number }>;
  mode?: "revenue" | "orders";
  showCompare?: boolean;
}) {
  const values = points.map((point) => (mode === "orders" ? point.orders || 0 : point.totalCents));
  const compareValues = showCompare ? points.map((point) => point.compareCents || 0) : [];
  const max = Math.max(...values, ...compareValues, 1);
  const width = 640;
  const height = 248;
  const padX = 12;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  if (!points.length) {
    return <p className="px-1 py-10 text-sm text-neutral-500">No paid sales in this range yet.</p>;
  }

  const coords = points.map((point, index) => {
    const x = padX + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW);
    const value = mode === "orders" ? point.orders || 0 : point.totalCents;
    const y = padY + innerH - (value / max) * innerH;
    const compareY = padY + innerH - ((point.compareCents || 0) / max) * innerH;
    return { x, y, compareY, value, ...point };
  });

  const line = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const area = `${line} L${coords[coords.length - 1].x},${padY + innerH} L${coords[0].x},${padY + innerH} Z`;
  const compareLine = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.compareY}`).join(" ");
  const peak = coords.reduce((best, point) => (point.value > best.value ? point : best), coords[0]);
  const gradientId = mode === "orders" ? "adminOrdersFill" : "adminSalesFill";

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full sm:h-64" role="img" aria-label={mode === "orders" ? "Orders chart" : "Revenue chart"}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c9a227" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#c9a227" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((step) => (
          <line
            key={step}
            x1={padX}
            x2={width - padX}
            y1={padY + innerH * (1 - step)}
            y2={padY + innerH * (1 - step)}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        {showCompare ? <path d={compareLine} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" /> : null}
        <path d={line} fill="none" stroke="#9a7b1f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={peak.x} cy={peak.y} r="4.5" fill="#1c1f26" stroke="#c9a227" strokeWidth="2" />
      </svg>
      {peak.value > 0 ? (
        <p className="absolute right-3 top-2 rounded-full bg-[#1c1f26] px-3 py-1 text-[11px] font-medium text-[#e4c65a]">
          Peak {new Date(peak.day).toLocaleDateString("en", { month: "short", day: "numeric" })}
        </p>
      ) : null}
      {showCompare ? <p className="mt-1 text-[11px] text-neutral-400">Solid = current · Dashed = previous period</p> : null}
    </div>
  );
}
