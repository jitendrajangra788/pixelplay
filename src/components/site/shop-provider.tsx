"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine, CatalogKind, CatalogRef } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";

type ListName = "cart" | "wishlist";

type ShopContextValue = {
  cart: CartLine[];
  wishlist: CatalogRef[];
  ready: boolean;
  addCart: (item: CatalogRef, qty?: number) => void;
  setQty: (item: CatalogRef, qty: number) => void;
  toggleWish: (item: CatalogRef) => void;
  remove: (list: ListName, item: CatalogRef) => void;
  clearCart: () => void;
  has: (list: ListName, item: CatalogRef) => boolean;
};

const ShopContext = createContext<ShopContextValue | null>(null);
const kinds = new Set<CatalogKind>(["photo", "video", "puzzle"]);

function isRef(item: unknown): item is CatalogRef {
  if (!item || typeof item !== "object") return false;
  const record = item as { kind?: unknown; id?: unknown };
  return typeof record.id === "string" && typeof record.kind === "string" && kinds.has(record.kind as CatalogKind);
}

function readWish(): CatalogRef[] {
  try {
    const parsed = JSON.parse(localStorage.getItem("puzzle-wishlist") || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRef);
  } catch {
    return [];
  }
}

function readCart(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem("puzzle-cart") || "[]");
    if (!Array.isArray(parsed)) return [];
    const lines = new Map<string, CartLine>();
    for (const item of parsed) {
      if (!isRef(item)) continue;
      const qty = Number((item as { qty?: unknown }).qty);
      const next = Number.isInteger(qty) && qty > 0 ? Math.min(qty, 20) : 1;
      const current = lines.get(catalogKey(item));
      lines.set(catalogKey(item), { ...item, qty: Math.min((current?.qty ?? 0) + next, 20) });
    }
    return [...lines.values()];
  } catch {
    return [];
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<CatalogRef[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCart(readCart());
    setWishlist(readWish());
    setReady(true);
  }, []);

  function write(key: string, items: unknown[]) {
    localStorage.setItem(key, JSON.stringify(items));
  }

  const value = useMemo<ShopContextValue>(() => {
    function has(list: ListName, item: CatalogRef) {
      return (list === "cart" ? cart : wishlist).some((entry) => catalogKey(entry) === catalogKey(item));
    }
    return {
      cart,
      wishlist,
      ready,
      addCart(item, qty = 1) {
        const amount = Math.min(Math.max(1, qty), 20);
        setCart((current) => {
          const next = current.some((entry) => catalogKey(entry) === catalogKey(item))
            ? current.map((entry) =>
                catalogKey(entry) === catalogKey(item) ? { ...entry, qty: Math.min(entry.qty + amount, 20) } : entry,
              )
            : [...current, { ...item, qty: amount }];
          write("puzzle-cart", next);
          return next;
        });
      },
      setQty(item, qty) {
        setCart((current) => {
          const next = qty < 1
            ? current.filter((entry) => catalogKey(entry) !== catalogKey(item))
            : current.map((entry) => (catalogKey(entry) === catalogKey(item) ? { ...entry, qty: Math.min(qty, 20) } : entry));
          write("puzzle-cart", next);
          return next;
        });
      },
      toggleWish(item) {
        setWishlist((current) => {
          const next = current.some((entry) => catalogKey(entry) === catalogKey(item))
            ? current.filter((entry) => catalogKey(entry) !== catalogKey(item))
            : [...current, item];
          write("puzzle-wishlist", next);
          return next;
        });
      },
      remove(list, item) {
        if (list === "cart") {
          setCart((current) => {
            const next = current.filter((entry) => catalogKey(entry) !== catalogKey(item));
            write("puzzle-cart", next);
            return next;
          });
        } else {
          setWishlist((current) => {
            const next = current.filter((entry) => catalogKey(entry) !== catalogKey(item));
            write("puzzle-wishlist", next);
            return next;
          });
        }
      },
      clearCart() {
        setCart([]);
        write("puzzle-cart", []);
      },
      has,
    };
  }, [cart, wishlist, ready]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("ShopProvider is missing");
  return value;
}
