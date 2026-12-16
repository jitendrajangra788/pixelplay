"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-5 py-20 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c9a227]">Something went wrong</p>
      <h1 className="mt-3 font-[family-name:var(--font-syne)] text-2xl font-bold text-[#f3eee4]">Page hiccup</h1>
      <p className="mt-3 text-sm leading-6 text-[#9a9080]">
        This page failed to load. Try again — your cart and account stay safe.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-sm font-semibold text-[#1a1408]"
        >
          Try again
        </button>
        <Link
          href="/puzzles"
          className="rounded-full border border-[#d4af37]/35 px-5 py-2.5 text-sm font-semibold text-[#e8d48a]"
        >
          Back to shop
        </Link>
      </div>
    </div>
  );
}
