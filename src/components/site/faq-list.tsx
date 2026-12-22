"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { storeFieldClass, storeGhostClass } from "@/lib/styles";

export function FaqList({
  items,
  contactHref = "/contact",
  headingLevel = 3,
}: {
  items: { id: string; question: string; answer: string }[];
  contactHref?: string;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q),
    );
  }, [items, query]);

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-8 text-center">
        <p className="text-sm text-[#9a9080]">No questions published yet. Check back soon, or reach the studio directly.</p>
        <Link href={contactHref} className={`${storeGhostClass} mt-4`}>
          Contact us
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="sr-only">Search FAQ</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search questions…"
          className={storeFieldClass}
        />
      </label>

      {filtered.length ? (
        <div className="divide-y divide-[#d4af37]/15 overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#12100c] shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
          {filtered.map((item) => {
            const expanded = open === item.id;
            return (
              <div key={item.id} className="bg-[#12100c]">
                <Heading>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#14110e]"
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : item.id)}
                  >
                    <span className="min-w-0 font-medium text-[#f3eee4] [text-wrap:pretty]">{item.question}</span>
                    <span className="shrink-0 text-[#e8d48a]" aria-hidden="true">
                      {expanded ? "–" : "+"}
                    </span>
                  </button>
                </Heading>
                {expanded ? (
                  <p className="whitespace-pre-line px-5 pb-5 text-sm leading-7 text-[#b7aea0]">{item.answer}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-8 text-sm text-[#9a9080]">
          No questions match “{query}”. Try another word or{" "}
          <button type="button" className="font-semibold text-[#e8d48a] underline" onClick={() => setQuery("")}>
            clear search
          </button>
          .
        </p>
      )}
    </div>
  );
}
