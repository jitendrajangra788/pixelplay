export type Stockable = {
  trackInventory: boolean;
  stockQty: number;
  allowBackorder: boolean;
  lowStockAt?: number;
};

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

export function stockLabel(item: Stockable) {
  if (!item.trackInventory) return "Not tracked";
  if (item.stockQty <= 0) return item.allowBackorder ? "Backorder" : "Out of stock";
  if (isLowStock(item)) return `Low · ${item.stockQty}`;
  return `In stock · ${item.stockQty}`;
}
