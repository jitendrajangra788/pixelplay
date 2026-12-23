export const SHOP_SORTS = [
  { id: "featured", label: "Recommended" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "name", label: "Name A–Z" },
] as const;

export type ShopSort = (typeof SHOP_SORTS)[number]["id"];

export function parseShopSort(value: string | undefined): ShopSort {
  return SHOP_SORTS.some((item) => item.id === value) ? (value as ShopSort) : "featured";
}
