"use client";

import { useEffect } from "react";
import { playNotifyChime } from "@/lib/notify-sound";

/** Plays once when the customer lands on the paid confirmation page. */
export function OrderSuccessChime({ orderId }: { orderId: string }) {
  useEffect(() => {
    const key = `order-chime:${orderId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode */
    }
    const timer = window.setTimeout(() => {
      void playNotifyChime("success");
    }, 250);
    return () => window.clearTimeout(timer);
  }, [orderId]);

  return null;
}
