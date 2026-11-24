"use client";

import { useEffect, useRef } from "react";
import { useShop } from "@/components/site/shop-provider";

export function ClearCart({ when }: { when: boolean }) {
  const shop = useShop();
  const cleared = useRef(false);

  useEffect(() => {
    if (!when || cleared.current) return;
    cleared.current = true;
    shop.clearCart();
  }, [when, shop]);

  return null;
}
