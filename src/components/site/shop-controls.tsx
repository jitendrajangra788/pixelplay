"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SHOP_SORTS, type ShopSort } from "@/lib/shop-sort";

/** Search-as-you-type and sort for the shop; updates the URL so results stay shareable. */
export function ShopControls({ q, sort }: { q: string; sort: ShopSort }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [text, setText] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  const [sent, setSent] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  if (q !== syncedQ) {
    setSyncedQ(q);
    if (!q || !sent.includes(q)) {
      setSent([q]);
      setText(q);
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function navigate(next: { q?: string; sort?: ShopSort }) {
    const query = new URLSearchParams(params.toString());
    query.delete("page");
    if (next.q !== undefined) {
      const value = next.q.trim();
      setSent((list) => [...list.slice(-9), value]);
      if (next.q.trim()) query.set("q", next.q.trim());
      else query.delete("q");
    }
    if (next.sort !== undefined) {
      if (next.sort === "featured") query.delete("sort");
      else query.set("sort", next.sort);
    }
    const href = query.toString() ? `${pathname}?${query}` : pathname;
    startTransition(() => router.replace(href, { scroll: false }));
  }

  function onType(value: string) {
    setText(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate({ q: value }), 300);
  }

  return (
    <div className="contents" aria-busy={pending}>
      <label className="relative col-span-2 row-start-1 block min-w-0 sm:col-span-1 sm:col-start-2 sm:w-64">
        <span className="sr-only">Search puzzles</span>
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9080]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13.5 13.5 17 17" />
        </svg>
        <input
          type="search"
          name="q"
          value={text}
          onChange={(event) => onType(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (timer.current) clearTimeout(timer.current);
            navigate({ q: text });
          }}
          placeholder="Search puzzles..."
          autoComplete="off"
          enterKeyHint="search"
          className="h-10 w-full rounded-full border border-[#d4af37]/30 bg-[#12100c] pl-10 pr-9 text-sm text-[#f3eee4] outline-none transition placeholder:text-[#8a8276] focus:border-[#c9a227]/70 focus:ring-4 focus:ring-[#c9a227]/10 [&::-webkit-search-cancel-button]:hidden"
        />
        {pending ? (
          <span
            aria-hidden="true"
            className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-[#e4c65a]/30 border-t-[#e4c65a]"
          />
        ) : text ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              if (timer.current) clearTimeout(timer.current);
              setText("");
              navigate({ q: "" });
            }}
            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[#9a9080] transition hover:bg-white/5 hover:text-[#f3eee4]"
          >
            ×
          </button>
        ) : null}
      </label>
      <select
        name="sort"
        value={sort}
        aria-label="Sort"
        onChange={(event) => navigate({ sort: event.target.value as ShopSort })}
        className="col-start-2 row-start-2 h-10 cursor-pointer rounded-full border-0 bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-4 text-sm font-semibold text-[#1a1408] outline-none focus-visible:ring-2 focus-visible:ring-[#e4c65a]/60 sm:col-start-3 sm:row-start-1"
      >
        {SHOP_SORTS.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
