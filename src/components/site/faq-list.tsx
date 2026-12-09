"use client";

import { useState } from "react";

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);

  if (!items.length) {
    return (
      <p className="rounded-2xl border border-dashed border-[#d9c9a8] bg-[#fbf7f0] px-5 py-8 text-sm text-neutral-500">
        No questions have been published yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      {items.map((item) => {
        const expanded = open === item.id;
        return (
          <div key={item.id} className="bg-white">
            <h3>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#fbf7f0]/70"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : item.id)}
              >
                <span className="font-medium text-neutral-950">{item.question}</span>
                <span className="text-[#9a7b1f]" aria-hidden="true">
                  {expanded ? "–" : "+"}
                </span>
              </button>
            </h3>
            {expanded ? <p className="px-5 pb-5 text-sm leading-7 text-neutral-600">{item.answer}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
