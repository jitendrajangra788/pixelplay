export type CatalogKind = "photo" | "video" | "puzzle";

export type CatalogCard = {
  id: string;
  kind: CatalogKind;
  title: string;
  href: string;
  image: string;
  category: string;
  categorySlug: string;
  blurb: string;
  featured: boolean;
  priceCents: number | null;
  compareAtCents?: number;
  rating: number;
  reviewCount: number;
  trackInventory?: boolean;
  stockQty?: number;
  allowBackorder?: boolean;
  lowStockAt?: number;
  videoUrl?: string;
};

export type CartLine = CatalogRef & { qty: number };

export type CatalogRef = {
  kind: CatalogKind;
  id: string;
};

export function catalogKey(item: CatalogRef) {
  return `${item.kind}:${item.id}`;
}
