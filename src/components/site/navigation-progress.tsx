"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Thin top progress bar on route changes — same cue big sites use for soft navigation. */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams.toString()}`;
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(false);
  const first = useRef(true);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setDone(false);
    setActive(true);
    timers.current.push(
      window.setTimeout(() => setDone(true), 420),
      window.setTimeout(() => {
        setActive(false);
        setDone(false);
      }, 700),
    );
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, [key]);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px] overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-[#b8962e] via-[#e4c65a] to-[#f0d56a] shadow-[0_0_12px_rgba(228,198,90,0.65)] transition-[transform,opacity] duration-500 ease-out"
        style={{
          transform: done ? "scaleX(1)" : "scaleX(0.72)",
          opacity: done ? 0 : 1,
        }}
      />
    </div>
  );
}
