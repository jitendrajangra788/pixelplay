"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClass, ghostButtonClass } from "@/lib/styles";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-neutral-200 bg-white px-5 py-12 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8f7320]">Something went wrong</p>
      <h1 className="mt-2 font-[family-name:var(--font-syne)] text-xl font-bold text-neutral-950">This page could not load</h1>
      <p className="mt-2 text-sm leading-6 text-neutral-500">
        Nothing was changed. Try again, or go back to the dashboard.
        {error.digest ? <span className="mt-1 block text-[11px] text-neutral-400">Ref {error.digest}</span> : null}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className={buttonClass}>
          Try again
        </button>
        <Link href="/admin" className={ghostButtonClass}>
          Dashboard
        </Link>
      </div>
    </div>
  );
}
