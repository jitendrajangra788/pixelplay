"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Soft revalidate after back-forward cache restore, or when the tab
 * returns after being hidden a while — no full hard reload.
 */
export function SoftReload() {
  const router = useRouter();
  const last = useRef(0);
  const hiddenAt = useRef(0);

  useEffect(() => {
    function refresh() {
      const now = Date.now();
      if (now - last.current < 4000) return;
      last.current = now;
      router.refresh();
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }

    function onVisible() {
      if (document.visibilityState === "hidden") {
        hiddenAt.current = Date.now();
        return;
      }
      if (hiddenAt.current && Date.now() - hiddenAt.current > 20_000) refresh();
    }

    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return null;
}
