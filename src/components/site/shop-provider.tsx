"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { CartLine, CatalogKind, CatalogRef } from "@/lib/catalog";
import { catalogKey } from "@/lib/catalog";
import { AuthModal } from "@/components/site/auth-modal";

type ListName = "cart" | "wishlist";
type AuthMode = "login" | "register";

type ShopContextValue = {
  cart: CartLine[];
  wishlist: CatalogRef[];
  ready: boolean;
  loggedIn: boolean;
  addCart: (item: CatalogRef, qty?: number) => void;
  setQty: (item: CatalogRef, qty: number) => void;
  toggleWish: (item: CatalogRef) => void;
  addWish: (item: CatalogRef) => void;
  remove: (list: ListName, item: CatalogRef) => void;
  clearCart: () => void;
  has: (list: ListName, item: CatalogRef) => boolean;
  openAuth: (mode?: AuthMode) => void;
};

const ShopContext = createContext<ShopContextValue | null>(null);
const kinds = new Set<CatalogKind>(["photo", "video", "puzzle"]);
const PENDING_KEY = "puzzle-pending-cart";

function isRef(item: unknown): item is CatalogRef {
  if (!item || typeof item !== "object") return false;
  const record = item as { kind?: unknown; id?: unknown };
  return typeof record.id === "string" && typeof record.kind === "string" && kinds.has(record.kind as CatalogKind);
}

const CART_KEY = "puzzle-cart";
const WISH_KEY = "puzzle-wishlist";
const EMPTY_CART: CartLine[] = [];
const EMPTY_WISH: CatalogRef[] = [];

function readRaw(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseWish(raw: string | null): CatalogRef[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRef);
  } catch {
    return [];
  }
}

function parseCart(raw: string | null): CartLine[] {
  try {
    const parsed = JSON.parse(raw || "[]");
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

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_KEY || event.key === WISH_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

let cartCache: { raw: string | null; value: CartLine[] } | null = null;
let wishCache: { raw: string | null; value: CatalogRef[] } | null = null;

function cartSnapshot() {
  const raw = readRaw(CART_KEY);
  if (!cartCache || cartCache.raw !== raw) cartCache = { raw, value: parseCart(raw) };
  return cartCache.value;
}

function wishSnapshot() {
  const raw = readRaw(WISH_KEY);
  if (!wishCache || wishCache.raw !== raw) wishCache = { raw, value: parseWish(raw) };
  return wishCache.value;
}

function write(key: string, items: unknown[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* storage full or blocked */
  }
  emit();
}

function updateCart(change: (current: CartLine[]) => CartLine[]) {
  write(CART_KEY, change(cartSnapshot()));
}

function updateWish(change: (current: CatalogRef[]) => CatalogRef[]) {
  write(WISH_KEY, change(wishSnapshot()));
}

const noopSubscribe = () => () => {};

function mergeCart(current: CartLine[], item: CatalogRef, qty = 1) {
  const amount = Math.min(Math.max(1, qty), 20);
  if (current.some((entry) => catalogKey(entry) === catalogKey(item))) {
    return current.map((entry) =>
      catalogKey(entry) === catalogKey(item) ? { ...entry, qty: Math.min(entry.qty + amount, 20) } : entry,
    );
  }
  return [...current, { ...item, qty: amount }];
}

export function ShopProvider({ children, loggedIn = false }: { children: React.ReactNode; loggedIn?: boolean }) {
  const cart = useSyncExternalStore(subscribe, cartSnapshot, () => EMPTY_CART);
  const wishlist = useSyncExternalStore(subscribe, wishSnapshot, () => EMPTY_WISH);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [pending, setPending] = useState<{ item: CatalogRef; qty: number } | null>(null);

  const commitCart = useCallback((item: CatalogRef, qty = 1) => {
    updateCart((current) => mergeCart(current, item, qty));
  }, []);

  // After full-page login, flush any cart item queued before the auth modal.
  useEffect(() => {
    if (!loggedIn || !ready) return;
    try {
      const raw = localStorage.getItem(PENDING_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { item?: unknown; qty?: unknown };
      localStorage.removeItem(PENDING_KEY);
      if (!isRef(parsed.item)) return;
      const qty = Number(parsed.qty);
      commitCart(parsed.item, Number.isInteger(qty) && qty > 0 ? qty : 1);
    } catch {
      /* ignore */
    }
  }, [loggedIn, ready, commitCart]);

  const openAuth = useCallback((mode: AuthMode = "login") => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const handleAuthSuccess = useCallback(() => {
    const queued = pending;
    setAuthOpen(false);
    setPending(null);
    try {
      localStorage.removeItem(PENDING_KEY);
    } catch {
      /* ignore */
    }
    if (queued) commitCart(queued.item, queued.qty);
  }, [pending, commitCart]);

  const value = useMemo<ShopContextValue>(() => {
    function has(list: ListName, item: CatalogRef) {
      return (list === "cart" ? cart : wishlist).some((entry) => catalogKey(entry) === catalogKey(item));
    }
    return {
      cart,
      wishlist,
      ready,
      loggedIn,
      addCart(item, qty = 1) {
        if (!loggedIn) {
          const queued = { item, qty };
          setPending(queued);
          try {
            localStorage.setItem(PENDING_KEY, JSON.stringify(queued));
          } catch {
            /* ignore */
          }
          setAuthMode("login");
          setAuthOpen(true);
          return;
        }
        commitCart(item, qty);
      },
      setQty(item, qty) {
        updateCart((current) =>
          qty < 1
            ? current.filter((entry) => catalogKey(entry) !== catalogKey(item))
            : current.map((entry) => (catalogKey(entry) === catalogKey(item) ? { ...entry, qty: Math.min(qty, 20) } : entry)),
        );
      },
      toggleWish(item) {
        if (!loggedIn) {
          setPending(null);
          setAuthMode("login");
          setAuthOpen(true);
          return;
        }
        updateWish((current) =>
          current.some((entry) => catalogKey(entry) === catalogKey(item))
            ? current.filter((entry) => catalogKey(entry) !== catalogKey(item))
            : [...current, item],
        );
      },
      addWish(item) {
        if (wishSnapshot().some((entry) => catalogKey(entry) === catalogKey(item))) return;
        updateWish((current) => [...current, item]);
      },
      remove(list, item) {
        const keep = <T extends CatalogRef>(current: T[]) => current.filter((entry) => catalogKey(entry) !== catalogKey(item));
        if (list === "cart") updateCart(keep);
        else updateWish(keep);
      },
      clearCart() {
        write(CART_KEY, []);
      },
      has,
      openAuth,
    };
  }, [cart, wishlist, ready, loggedIn, commitCart, openAuth]);

  return (
    <ShopContext.Provider value={value}>
      {children}
      <AuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => {
          setAuthOpen(false);
          setPending(null);
        }}
        onModeChange={setAuthMode}
        onSuccess={handleAuthSuccess}
      />
    </ShopContext.Provider>
  );
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("ShopProvider is missing");
  return value;
}
