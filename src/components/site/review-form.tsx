"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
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
  const router = useRouter();
  const [state, action] = useActionState(submitReview, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, state.message, router]);

  if (!signedIn) {
    return (
      <p className="mt-4 text-sm text-[#9a9080]">
        <Link href={`/account/login?next=${encodeURIComponent(returnPath)}`} className="font-semibold text-[#e8d48a]">Log in</Link> to rate this puzzle.
      </p>
    );
  }

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="puzzleId" value={puzzleId} />
      {state.message ? (
        <p className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Your rating
        <select name="rating" defaultValue={current ? String(current.rating) : "5"} className={storeFieldClass} aria-invalid={state.fieldErrors?.rating ? true : undefined}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>
          ))}
        </select>
        {state.fieldErrors?.rating ? <span className="text-sm text-rose-400">{state.fieldErrors.rating}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Comment
        <textarea name="body" rows={4} defaultValue={current?.body} placeholder="How did this puzzle play?" className={storeFieldClass} aria-invalid={state.fieldErrors?.body ? true : undefined} />
        {state.fieldErrors?.body ? <span className="text-sm text-rose-400">{state.fieldErrors.body}</span> : null}
      </label>
      <button className={`${storeButtonClass} w-fit`}>{current ? "Update rating" : "Save rating"}</button>
    </form>
  );
}
