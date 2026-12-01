"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { submitReview } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function ReviewForm({
  puzzleId,
  returnPath,
  signedIn,
  current,
}: {
  puzzleId: string;
  returnPath: string;
  signedIn: boolean;
  current?: { rating: number; body: string };
}) {
  const [state, action] = useActionState(submitReview, initialState);

  if (!signedIn) {
    return (
      <p className="mt-4 text-sm text-[#5d6b88]">
        <Link href={`/account/login?next=${encodeURIComponent(returnPath)}`} className="font-semibold text-[#9a7428]">Log in</Link> to rate this puzzle.
      </p>
    );
  }

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="puzzleId" value={puzzleId} />
      {state.message ? (
        <p className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "border border-emerald-200 bg-emerald-50 text-emerald-800" : "border border-rose-200 bg-rose-50 text-rose-700"}`}>
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-1 text-sm font-medium text-[#172044]">
        Your rating
        <select name="rating" defaultValue={current ? String(current.rating) : "5"} className={storeFieldClass}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#172044]">
        Comment
        <textarea name="body" rows={4} defaultValue={current?.body} placeholder="How did this puzzle play?" className="w-full rounded-2xl border border-[#e4e7f2] px-4 py-3 text-sm text-[#172044] outline-none focus:border-[#9a7428]" />
      </label>
      <button className={`${storeButtonClass} w-fit`}>{current ? "Update rating" : "Save rating"}</button>
    </form>
  );
}
