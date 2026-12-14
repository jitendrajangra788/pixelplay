export type Stockable = {
  trackInventory: boolean;
  stockQty: number;
  allowBackorder: boolean;
  lowStockAt?: number;
};

export type StockStatus = "untracked" | "out" | "backorder" | "low" | "ok";

export function isInStock(item: Stockable, quantity = 1) {
  if (!item.trackInventory) return true;
  if (item.stockQty >= quantity) return true;
  return item.allowBackorder;
}

export function isLowStock(item: Stockable) {
  if (!item.trackInventory) return false;
  const threshold = item.lowStockAt ?? 5;
  return item.stockQty <= threshold;
}

export function stockStatus(item: Stockable): StockStatus {
  if (!item.trackInventory) return "untracked";
  if (item.stockQty <= 0) return item.allowBackorder ? "backorder" : "out";
  if (isLowStock(item)) return "low";
  return "ok";
}

export function stockLabel(item: Stockable) {
  const status = stockStatus(item);
  if (status === "untracked") return "Not tracked";
  if (status === "out") return "Out of stock";
  if (status === "backorder") return "Backorder";
  if (status === "low") return `Low · ${item.stockQty}`;
  return `In stock · ${item.stockQty}`;
}

export function stockStatusMeta(status: StockStatus) {
  switch (status) {
    case "out":
      return { label: "Out of stock", className: "border-rose-200 bg-rose-50 text-rose-700" };
    case "backorder":
      return { label: "Backorder", className: "border-amber-200 bg-amber-50 text-amber-800" };
    case "low":
      return { label: "Low stock", className: "border-orange-200 bg-orange-50 text-orange-800" };
    case "ok":
      return { label: "In stock", className: "border-emerald-200 bg-emerald-50 text-emerald-700" };
    default:
      return { label: "Not tracked", className: "border-neutral-200 bg-neutral-50 text-neutral-600" };
  }
}

/** Fill ratio for stock meter (0–1). Untracked returns null. */
export function stockFillRatio(item: Stockable) {
  if (!item.trackInventory) return null;
  const threshold = Math.max(item.lowStockAt ?? 5, 1);
  const healthy = threshold * 3;
  return Math.max(0, Math.min(1, item.stockQty / healthy));
}
